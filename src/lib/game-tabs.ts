export const playerGameTabs=['passport','tasks','qr','scan','connections','ranking','history'] as const;
export const adminGameTabs=['players','tasks','reviews','quiz','settings'] as const;
export function resolveGameTab(value:string|null,allowed:readonly string[],fallback:string) {
 return value&&allowed.includes(value)?value:fallback;
}
export function gameTabUrl(current:string,tab:string) {
 const url=new URL(current);url.searchParams.set('tab',tab);url.searchParams.delete('challenge');
 return url.pathname+url.search+url.hash;
}
export function gameChallengeUrl(current:string,challenge:string) {
 const url=new URL(gameTabUrl(current,'tasks'),current);url.searchParams.set('challenge',challenge);
 return url.pathname+url.search+url.hash;
}
