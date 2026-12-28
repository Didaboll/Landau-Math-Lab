import {useState} from 'react';
export default function IslandProbe(){const [n,setN]=useState(0);return <button type="button" onClick={()=>setN(v=>v+1)}>Тест интерактивности: {n}</button>}
