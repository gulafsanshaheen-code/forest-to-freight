import { operation } from '@/config/operations';
export function validateOperation(key:string,status:string,details:Record<string,unknown>){
 const def=operation(key); if(!def || !def.statuses.includes(status)) throw new Error('Invalid record status.');
 for(const f of def.fields){const v=String(details[f.key]??'').trim();if(f.required&&!v)throw new Error(`${f.label} is required.`);if(v.length>(f.max??200))throw new Error(`${f.label} is too long.`);if(f.type==='number'&&v&&(!Number.isFinite(Number(v))||Number(v)<0))throw new Error(`${f.label} must be zero or more.`);if(f.options&&v&&!f.options.includes(v))throw new Error(`Invalid ${f.label}.`);}
 if(details['to']&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(details['to'])))throw new Error('Enter a valid recipient email.');
 for(const k of ['expiry','assessment_date','execution_date']){const s=String(details[k]??'');if(s&&(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s))))throw new Error('Enter dates as YYYY-MM-DD.');}
 if(key==='contracts'&&Number(details['delivered_m3']??0)>Number(details['ordered_m3']??0))throw new Error('Delivered volume cannot exceed ordered volume.');
 if(key==='contracts'&&Number(details['ordered_m3']??0)>Number(details['contracted_m3']??0))throw new Error('Ordered volume cannot exceed contracted volume.');
 if(key==='datev'&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(details['period']??'')))throw new Error('Enter an export period as YYYY-MM.');
 if(key==='eudr'){
  let geo:unknown;try{geo=JSON.parse(String(details['geojson']??''));}catch{throw new Error('Enter valid GeoJSON.');}
  if(!geo||typeof geo!=='object'||!('type'in geo)||!['FeatureCollection','Feature','Polygon','MultiPolygon','Point'].includes(String(geo.type)))throw new Error('Use a GeoJSON FeatureCollection or harvest geometry.');
  if(status==='approved'&&(!details['traces_reference']||!details['risk_mitigation']||!Array.isArray(details['evidence'])||!details['evidence'].length))throw new Error('Approval requires TRACES, mitigation and evidence documents.');
 }
 if((key==='integrations'||key==='banking')&&details['base_url']){const u=new URL(String(details['base_url']));if(u.protocol!=='https:')throw new Error('Use an HTTPS endpoint.');}
}
