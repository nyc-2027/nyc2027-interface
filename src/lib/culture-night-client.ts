import type { CultureAccess } from './culture-night';
export async function cultureRequest<T>(path:string,locale:'vi'|'en',init:RequestInit = {}):Promise<T> {
  const response=await fetch(path,{...init,cache:'no-store',headers:{...(init.body?{'Content-Type':'application/json'}:{}),...init.headers}});
  const data=await response.json();if(!response.ok)throw new Error(data.error?.[locale]|| (locale==='en'?'Unable to complete the request. Please retry.':'Chưa thực hiện được. Vui lòng thử lại.'));return data;
}
const accessKey='nyc-culture-access-v1';
export function parseCultureAccess(value:string):CultureAccess|null {
  const [id,token,...rest]=value.trim().split('.');
  return !rest.length&&/^[a-f0-9-]{36}$/.test(id||'')&&/^[a-f0-9]{64}$/.test(token||'')?{id,token}:null;
}
export function saveCultureAccess(access:CultureAccess){try{localStorage.setItem(accessKey,`${access.id}.${access.token}`);}catch{/* The management code remains visible for manual saving. */}}
export function readCultureAccess(){try{return parseCultureAccess(localStorage.getItem(accessKey)||'');}catch{return null;}}
export function clearCultureAccess(){try{localStorage.removeItem(accessKey);}catch{/* Already unavailable. */}}
