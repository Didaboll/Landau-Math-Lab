/* Exact Laurent-polynomial CAS, no evaluation of JavaScript. */
(function(root){
const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a||1n};
function Q(a,b=1n){if(!b)throw Error('Деление на ноль');if(b<0n){a=-a;b=-b}let g=gcd(a,b);return [a/g,b/g]}
const add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]), mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]);
function normalize(s){s=s.trim().replace(/−/g,'-').replace(/·|×|\\cdot|\\times/g,'*').replace(/\\left|\\right/g,'').replace(/\\(?:tfrac|dfrac)/g,'\\frac').replace(/\s+/g,'');
 function group(i){if(s[i]!=='{')throw Error('После \\frac нужны две группы в фигурных скобках');let d=1,j=i+1;for(;j<s.length&&d;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--}if(d)throw Error('Незакрытая скобка');return [s.slice(i+1,j-1),j]}
 let guard=0;while(s.includes('\\frac')){if(++guard>30)throw Error('Слишком много дробей');let i=s.lastIndexOf('\\frac');let [a,j]=group(i+5),[b,k]=group(j);s=s.slice(0,i)+'(('+a+')/('+b+'))'+s.slice(k)}return s.replace(/\{/g,'(').replace(/\}/g,')').replace(/\^\^/g,'?');}
function parse(raw,vars,positive){if(typeof raw!=='string'||raw.length>240)throw Error('Слишком длинное выражение');let s=normalize(raw);if(!s)throw Error('Введи выражение');let tokens=s.match(/\d+(?:\.\d+)?|\.[0-9]+|[A-Za-z][A-Za-z0-9]*|[+\-*/^()]/g)||[];if(tokens.join('')!==s||tokens.length>180)throw Error('Синтаксис вне поддерживаемого набора');let N=vars.length,z=Array(N).fill(0),key=e=>e.join(','),zero=key(z),kexp=k=>N?k.split(',').map(Number):[],make=(e,q)=>q[0]?new Map([[key(e),q]]):new Map(),constant=q=>make(z,q),one=()=>constant(Q(1n));let p=0,depth=0;
 function put(m,k,v){let a=add(m.get(k)||Q(0n),v);if(!a[0])m.delete(k);else m.set(k,a);if(m.size>500||a[0].toString().length>150||a[1].toString().length>150)throw Error('Превышен размер символьного вычисления')}
 function plus(a,b,sg=1n){let m=new Map(a);for(let [k,q] of b)put(m,k,Q(sg*q[0],q[1]));return m}
 function times(a,b){let m=new Map();for(let [ka,qa] of a)for(let [kb,qb] of b){let e=kexp(ka).map((v,i)=>v+kexp(kb)[i]);if(e.some(x=>Math.abs(x)>100))throw Error('Слишком высокая степень');put(m,key(e),mul(qa,qb))}return m}
 function inv(a){if(a.size!==1)throw Error('Делитель не является ненулевым одночленом');let [[k,q]]=a;let e=kexp(k);if(e.some((v,i)=>v!==0&&!positive.includes(vars[i])))throw Error('Не доказана ненулевость знаменателя');return make(e.map(x=>-x),Q(q[1],q[0]))}
 function pow(a,n){if(!Number.isInteger(n)||Math.abs(n)>20)throw Error('Поддерживаются целые степени от −20 до 20');if(n===0){if(a.size===0)throw Error('0^0 не определено');if(a.size!==1||kexp([...a.keys()][0]).some((v,i)=>v!==0&&!positive.includes(vars[i])))throw Error('Ненулевость основания степени 0 не установлена');return one()}if(n<0){a=inv(a);n=-n}let b=one();while(n-- >0)b=times(b,a);return b}
 function atom(){if(++depth>45)throw Error('Слишком глубокие скобки');let t=tokens[p++],a;if(t==='('){a=expr();if(tokens[p++]!==')')throw Error('Ожидалась закрывающая скобка')}else if(t&&/^\d|^\./.test(t)){let [u,v='']=t.split('.');a=constant(Q(BigInt((u||'0')+v),10n**BigInt(v.length)))}else if(vars.includes(t)){let e=[...z];e[vars.indexOf(t)]=1;a=make(e,Q(1n))}else throw Error('Неизвестный символ: '+(t||'конец выражения'));depth--;return a}
 function power(){let a=atom();if(tokens[p]==='^'){p++;let par=tokens[p]==='(';if(par)p++;let sg=tokens[p]==='-'?(p++,-1):tokens[p]==='+'?(p++,1):1;let t=tokens[p++];if(!t||!/^\d+$/.test(t))throw Error('Степень должна быть целым числом');if(par&&tokens[p++]!==')')throw Error('Незакрытая степень');a=pow(a,sg*Number(t))}return a}
 function unary(){let sg=1n;while(tokens[p]==='+'||tokens[p]==='-'){if(tokens[p++]==='-')sg=-sg}let a=power();return sg<0n?plus(new Map(),a,-1n):a}
 function term(){let a=unary();while(tokens[p]==='*'||tokens[p]==='/'){let op=tokens[p++],b=unary();a=times(a,op==='/'?inv(b):b)}return a}
 function expr(){let a=term();while(tokens[p]==='+'||tokens[p]==='-'){let op=tokens[p++];a=plus(a,term(),op==='+'?1n:-1n)}return a}
 let m=expr();if(p!==tokens.length)throw Error('Неявное умножение не поддерживается: используй *');return m;
}
function check(input,expected,positive=[]){try{let vars=[...new Set((expected.match(/[A-Za-z][A-Za-z0-9]*/g)||[]).concat(positive))].sort();let a=parse(input,vars,positive),b=parse(expected,vars,positive);let eq=a.size===b.size&&[...a].every(([k,q])=>{let v=b.get(k);return v&&v[0]===q[0]&&v[1]===q[1]});return {state:eq?'confirmed':'refuted',message:eq?'Точное равенство коэффициентов установлено.':'Нормальные формы различаются.'}}catch(e){return {state:'unknown',message:e.message}}}
root.LandauCAS={check,normalize};if(typeof module!=='undefined')module.exports=root.LandauCAS;
})(typeof window==='undefined'?globalThis:window);
