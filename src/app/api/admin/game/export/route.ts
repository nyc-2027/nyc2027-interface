import ExcelJS from 'exceljs';
import { currentAdmin } from '@/lib/admin-auth';
import { gameRun } from '@/lib/game-server';
import { supabase } from '@/lib/registration-server';
export const runtime = 'nodejs';
export async function GET() {
  const admin = await currentAdmin(); if (!admin) return new Response('Unauthorized', { status: 401 });
  try {
    const state = await gameRun(null, 'admin_state', {}, admin.email);
    const workbook = new ExcelJS.Workbook();
    const names = new Map<string,string>(state.players.map((p: {id: string; full_name: string}) => [p.id,p.full_name]));
    const addSheet = (name: string, rows: Record<string, unknown>[]) => {
      const sheet = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
      const columns = [...new Set(rows.flatMap(row => Object.keys(row)))];
      sheet.columns = columns.map(key => ({ key, header: key, width: 26 }));
      rows.forEach(row => sheet.addRow(Object.fromEntries(Object.entries(row).map(([k,v]) => [k, typeof v === 'object' ? JSON.stringify(v) : v]))));
      sheet.getRow(1).font = { bold: true }; if (columns.length) sheet.autoFilter = { from: { row:1,column:1 }, to: { row:1,column:columns.length } };
    };
    addSheet('Players',state.players); addSheet('Challenges',state.challenges); addSheet('Media',state.submissions); addSheet('Audit',state.audit);
    for (const table of ['game_points','game_connections','game_forms','game_attempts','game_final_rankings']) {
      const all: Record<string,unknown>[] = [];
      for (let offset = 0;; offset += 500) {
        const rows = await (await supabase(`rest/v1/${table}?select=*&order=${table === 'game_points' ? 'id' : table === 'game_connections' ? 'a,b' : table === 'game_attempts' ? 'id' : 'player_id'}&offset=${offset}&limit=500`)).json();
        all.push(...rows.map((row: Record<string,unknown>) => { const { questions: _questions, ...safe } = row; return { ...safe, player_name: names.get(String(row.player_id)) || '' }; }));
        if (rows.length < 500) break;
      }
      addSheet(table.replace('game_',''),all);
    }
    return new Response(new Uint8Array(await workbook.xlsx.writeBuffer()), { headers: { 'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition':'attachment; filename="NYC2027-Impactor.xlsx"', 'Cache-Control':'no-store' } });
  } catch { return new Response('Export unavailable', { status:503 }); }
}
