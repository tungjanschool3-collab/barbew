import writeXlsxFile from 'write-excel-file'
export async function excel(sheets){
 const rows=sheets.map(({rows})=>rows.map((row,i)=>row.map(value=>({
    value:typeof value==='number'?value:String(value??'').slice(0,32760),
    type:typeof value==='number'?Number:String,
    ...(i?{}:{fontWeight:'bold',backgroundColor:'#21458B',color:'#ffffff'})
 }))))
 await writeXlsxFile(rows,{sheets:sheets.map(s=>s.title),columns:sheets.map(s=>s.rows[0].map((_,i)=>({width:i>5?36:22}))),fileName:'BarBew-Team.xlsx'})
}
