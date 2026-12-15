const el = id => document.getElementById(id)
const money = n => 'S/ ' + n.toLocaleString('es-PE').replaceAll(',', ' ')
const pct = n => (n*100).toFixed(1).replace('.', ',')+' %'
function totales(rows) {
  const ingresos = rows.reduce((s,r)=>s+r[5],0)
  const utilidad = ingresos-rows.reduce((s,r)=>s+r[6],0)
  return {ingresos, utilidad, margen:utilidad/ingresos}
}
function mostrarPanel(){
  const ciudad = el('ciudad').value
  const categoria = el('categoria').value
  const local = ventas.filter(r=>!ciudad||r[2]===ciudad)
  const filtradas = local.filter(r=>!categoria||r[3]===categoria)
  const total = totales(filtradas)
  el('ingresos').textContent=money(total.ingresos)
  el('utilidad').textContent=money(total.utilidad)
  el('margen').textContent=pct(total.margen)
  const meses = Array.from({length:12},(_,i)=>{
    const registros=filtradas.filter(r=>r[0]===i+1)
    return {mes:registros[0][1],...totales(registros)}
  })
  const max = Math.max(...meses.map(m=>m.ingresos))
  const chart=el('chart')
  chart.replaceChildren()
  for(const m of meses){
    const bar=document.createElement('button')
    bar.style.setProperty('--valor',m.ingresos/max*100+'%')
    bar.textContent=m.mes
    bar.title=m.mes+' · '+money(m.ingresos)
    bar.setAttribute('aria-label',bar.title)
    bar.setAttribute('aria-pressed','false')
    bar.onclick=()=>{
      for(const otra of chart.children) otra.setAttribute('aria-pressed',String(otra===bar))
      el('detalle').textContent=m.mes+' · '+money(m.ingresos)+' en ventas · '+pct(m.margen)+' de margen'
    }
    chart.append(bar)
    if(m.ingresos===max) bar.click()
  }
  const cats = [...new Set(local.map(r=>r[3]))].map(cat=>({cat,...totales(local.filter(r=>r[3]===cat))}))
  const mejor = cats.reduce((a,b)=>a.margen>b.margen?a:b)
  const lider = cats.reduce((a,b)=>a.ingresos>b.ingresos?a:b)
  el('insight').textContent=categoria ?
    categoria+' representa el '+pct(total.ingresos/totales(local).ingresos)+' de las ventas de '+(ciudad||'las tres ciudades')+' y aporta '+money(total.utilidad)+' de utilidad bruta.' :
    lider.cat+' lidera en ventas, con '+money(lider.ingresos)+'. '+mejor.cat+' tiene el mayor margen bruto, con un '+pct(mejor.margen)+'.'
}
el('ciudad').onchange=el('categoria').onchange=mostrarPanel
el('reset').onclick=()=>{el('ciudad').value=el('categoria').value='';mostrarPanel()}
mostrarPanel()

// Clasificador multinomial entrenado en el navegador con consultas ficticias.
const entrenamiento = {
  Entrega: ['Mi envío salió con retraso','El pedido llegó tarde','Demora en la entrega a domicilio','No recibí el paquete','¿Dónde está mi envío?','El repartidor no encontró mi dirección','Quiero rastrear el pedido','No llega el paquete','Se retrasó el despacho','Llevo días esperando la entrega'],
  Pagos:['Me cobraron doble en la tarjeta','Quiero un reembolso','Pago rechazado por el banco','La tarjeta no funciona al pagar','No recibí la factura','El cobro es incorrecto','Necesito mi boleta','Me descontaron dos veces el monto','El cargo aparece duplicado','No veo la devolución del dinero'],
  Producto:['El producto llegó roto','La talla es incorrecta','No funciona el aparato','El color es diferente','La calidad es mala','Quiero cambiar el artículo defectuoso','Llegó dañado y con manchas','Faltan piezas del producto','Se rompió al usarlo','El equipo tiene una falla']
}
const stop = new Set('como para con los las por una que del muy quiero tengo necesito esta donde han sin pero hay son todo mal dos fue era dia mis pedido pedidos esto veces ese'.split(' '))
function palabras(frase){
  return (frase.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z]{3,}/g)||[])
    .filter(w=>!stop.has(w)).map(w=>w.startsWith('cobr') ? 'cobr' : w.slice(0,5))
}
const vocab = new Set()
const modelo=Object.entries(entrenamiento).map(([tema,frases])=>{
  const tokens=frases.flatMap(palabras)
  const conteo=new Map()
  for(const t of tokens){vocab.add(t);conteo.set(t,(conteo.get(t)||0)+1)}
  return {tema,conteo,n:tokens.length}
})
function predecir(frase){
  const tokens=palabras(frase).filter(t=>vocab.has(t))
  if(!tokens.length) return null
  // Las clases tienen la misma probabilidad previa. Suavizado de Laplace.
  const scores=modelo.map(({tema,conteo,n})=>({
    tema,puntaje:tokens.reduce((s,t)=>s+Math.log(((conteo.get(t)||0)+1)/(n+vocab.size)),0)
  })).sort((a,b)=>b.puntaje-a.puntaje)
  return scores[0].puntaje-scores[1].puntaje<0.10 ? null : scores[0].tema
}
const muestra=['La entrega se retrasó varios días','Tengo un cargo extra en mi tarjeta','El equipo llegó con una falla','El paquete no llega a mi dirección','No recibí la boleta de pago','Necesito rastrear mi pedido','El producto tiene manchas','La entrega a domicilio demora mucho','No veo mi reembolso en el banco','Me enviaron otra talla','El repartidor se retrasó','Me cobraron el pedido dos veces']
const ejemplo=['La calidad del producto es mala','El banco rechazó el pago','No encuentro el número de rastreo de mi envío']
let indice=0
function clasificar(){
  const tema=predecir(el('comentario').value)
  el('prediction').textContent=tema ? 'Tema detectado · '+tema : 'No hay pistas suficientes. Añade un detalle sobre lo que pasó.'
}
el('clasificar').onsubmit=e=>{e.preventDefault();clasificar()}
el('comentario').oninput=()=>{el('prediction').textContent='Pulsa Clasificar para analizar el nuevo comentario.'}
el('ejemplo').onclick=()=>{
  el('comentario').value=ejemplo[indice++%ejemplo.length]
  clasificar()
}
clasificar()
const grupos = {}
for(const t of muestra) (grupos[predecir(t)||'Sin clasificar'] ??= []).push(t)
for(const [tema,lista] of Object.entries(grupos).sort((a,b)=>b[1].length-a[1].length)){
  const row=document.createElement('button')
  row.textContent=tema+' · '+lista.length
  row.style.setProperty('--valor',lista.length/muestra.length*100+'%')
  row.setAttribute('aria-pressed','false')
  row.onclick=()=>{
    for(const b of el('temas').children) b.setAttribute('aria-pressed',String(b===row))
    el('muestra').replaceChildren(...lista.map(t=>{
      const li=document.createElement('li')
      li.textContent=t
      return li
    }))
  }
  el('temas').append(row)
}
el('temas').firstElementChild.click()


