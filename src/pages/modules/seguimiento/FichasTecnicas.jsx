import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer, LabelList } from "recharts";
import { exportarFichaPDF, exportarFichaExcel } from "../../../utils/exportarFicha";
import { ClipboardList, Plus, ArrowLeft, Trash2, Edit3, FileText, FileSpreadsheet, Target, Activity } from "lucide-react";
import '../../../styles/DynamicForm.css';

const FORM_VACIO = {
  nombre_indicador:"", eje:"", tema:"", politica_publica:"",
  objetivo:"", estrategia:"", anio: 2025,
  valor_inicial:"", avance_anual:"", meta_anual:"", meta_trianual:"",
  analisis_cualitativo:"", unidad_medida:"",
  medios_verificacion:"", supuestos:"", dependency_id:""
};

export default function FichasTecnicas({ color = "#eab308" }) {
  const [vista, setVista] = useState("lista");
  const [fichas, setFichas] = useState([]);
  const [listaDependencias, setListaDependencias] = useState([]); // 🚀 Estado autónomo para el select
  const [form, setForm] = useState(FORM_VACIO);
  const [editando, setEditando] = useState(null);
  const [fichaSel, setFichaSel] = useState(null);
  const [filtroAnio, setFiltroAnio] = useState(null);
  const [filtroDep, setFiltroDep] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    // 1. Cargar la lista de Fichas Técnicas
    fetch("https://sistema-planeacion-production.up.railway.app/api/fichas/lista")
      .then(r => r.json())
      .then(setFichas)
      .catch(() => console.error("Error cargando fichas"));

    // 2. 🚀 THE FIX: Cargar el catálogo de dependencias automáticamente
    fetch("https://sistema-planeacion-production.up.railway.app/api/planeacion/dashboard")
      .then(r => r.json())
      .then(setListaDependencias)
      .catch(() => console.error("Error cargando dependencias para el formulario"));
  }, []);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleGuardar = async () => {
    if (!form.nombre_indicador || !form.dependency_id) {
      alert("El nombre del indicador y la dependencia son obligatorios.");
      return;
    }
    setEnviando(true);
    try {
      const url = editando
        ? `https://sistema-planeacion-production.up.railway.app/api/fichas/actualizar/${editando}`
        : "https://sistema-planeacion-production.up.railway.app/api/fichas/crear";
      const method = editando ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      
      if (editando) {
        setFichas(prev => prev.map(f => f.id === editando ? data : f));
      } else {
        setFichas(prev => [data, ...prev]);
      }
      setForm(FORM_VACIO);
      setEditando(null);
      setVista("lista");
      alert("✅ Ficha guardada correctamente");
    } catch { alert("Error al guardar la ficha."); }
    setEnviando(false);
  };

  const handleEliminar = async (id) => {
    if (!window.confirm("¿Estás seguro de eliminar esta ficha permanentemente?")) return;
    try {
      await fetch(`https://sistema-planeacion-production.up.railway.app/api/fichas/eliminar/${id}`, { method:"DELETE" });
      setFichas(prev => prev.filter(f => f.id !== id));
      if (fichaSel?.id === id) setFichaSel(null);
    } catch { alert("Error al eliminar la ficha."); }
  };

  const abrirEditar = (ficha) => {
    setForm({ ...ficha });
    setEditando(ficha.id);
    setVista("form");
  };

  const fichasFiltradas = fichas.filter(f => {
    if (filtroAnio && Number(f.anio) !== filtroAnio) return false;
    if (filtroDep && f.dependency_id !== filtroDep) return false;
    return true;
  });

  const aniosUnicos = [...new Set(fichas.map(f => f.anio))].sort((a,b) => b-a);
  const depsUnicas = [...new Map(fichas.filter(f=>f.dependency_id).map(f=>[f.dependency_id,{id:f.dependency_id,name:f.dependencia_nombre}])).values()];

  const datosGrafica = fichaSel ? [
    { name:"Valor inicial",  value: Number(fichaSel.valor_inicial || 0),  fill:"#3b82f6" },
    { name:"Avance anual",   value: Number(fichaSel.avance_anual  || 0),  fill:"#94a3b8" },
    { name:"Meta anual",     value: Number(fichaSel.meta_anual    || 0),  fill: color },
    { name:"Meta trianual",  value: Number(fichaSel.meta_trianual || 0),  fill:"#64748b" },
  ] : [];

  const inputStyle = { width:"100%", padding:"10px 12px", borderRadius:"8px", border:"1px solid rgba(255,255,255,0.1)", fontSize:"13px", boxSizing:"border-box", background:"rgba(0,0,0,0.2)", color:"#fff", outline:"none" };
  const labelStyle = { display:"block", fontWeight:"600", fontSize:"12px", marginBottom:"6px", color:"#aaa" };

  return (
    <div className="module-container fade-in" style={{ '--theme-color': color }}>

      {/* HEADER PRINCIPAL */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"2rem", flexWrap:"wrap", gap:"12px" }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ClipboardList size={28} color={color} />
          <div>
            <h2 style={{ color: '#fff', margin: 0 }}>Fichas Técnicas de Indicadores</h2>
            <p style={{ margin: '4px 0 0 0', color: '#888', fontSize: '0.85rem' }}>PMD 2024-2027</p>
          </div>
        </div>
        
        <button
          onClick={() => { setForm(FORM_VACIO); setEditando(null); setVista(vista==="form" ? "lista" : "form") }}
          style={{ background: vista==="form" ? "transparent" : color, color: vista==="form" ? "#fff" : "#000", border: vista==="form" ? "1px solid rgba(255,255,255,0.2)" : "none", borderRadius:"8px", padding:"10px 20px", fontSize:"13px", fontWeight:"bold", cursor:"pointer", display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          {vista==="form" ? <><ArrowLeft size={16}/> Volver al listado</> : <><Plus size={16}/> Nueva ficha</>}
        </button>
      </div>

      {/* VISTA FORMULARIO */}
      {vista === "form" && (
        <div className="glass-card fade-in" style={{ padding:"24px", maxWidth:"900px", margin:"0 auto" }}>
          <h3 style={{ margin:"0 0 24px 0", color:"#fff", borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px' }}>
            {editando ? "Editar Ficha Técnica" : "Crear Nueva Ficha Técnica"}
          </h3>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"20px", marginBottom:"20px" }}>
            <div style={{ gridColumn:"1/-1" }}>
              <label style={labelStyle}>Nombre del indicador *</label>
              <input name="nombre_indicador" value={form.nombre_indicador} onChange={handleChange} placeholder="Ej: Incremento del índice de vialidades..." style={inputStyle} />
            </div>

            <div style={{ gridColumn:"1/-1" }}>
              <label style={labelStyle}>Dependencia Responsable *</label>
              {/* 🚀 AHORA LEE DE listaDependencias, 100% SEGURO QUE TENDRÁ DATOS */}
              <select name="dependency_id" value={form.dependency_id} onChange={handleChange} style={inputStyle}>
                <option value="" style={{ color: '#000' }}>Selecciona una dependencia...</option>
                {listaDependencias.map(d => <option key={d.id} value={d.id} style={{ color: '#000' }}>{d.name}</option>)}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Año de Medición</label>
              <select name="anio" value={form.anio} onChange={handleChange} style={inputStyle}>
                <option value={2025} style={{ color: '#000' }}>2025</option>
                <option value={2026} style={{ color: '#000' }}>2026</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>Unidad de medida</label>
              <input name="unidad_medida" value={form.unidad_medida} onChange={handleChange} placeholder="Ej: Porcentaje, Número, Metros" style={inputStyle} />
            </div>

            {[
              { name:"eje", label:"Eje del PMD" },
              { name:"tema", label:"Tema" },
              { name:"politica_publica", label:"Política Pública" },
            ].map(f => (
              <div key={f.name}>
                <label style={labelStyle}>{f.label}</label>
                <input name={f.name} value={form[f.name]} onChange={handleChange} style={inputStyle} />
              </div>
            ))}

            <div style={{ gridColumn:"1/-1" }}>
              <label style={labelStyle}>Objetivo</label>
              <textarea name="objetivo" value={form.objetivo} onChange={handleChange} rows={2} style={{ ...inputStyle, resize:"vertical" }} />
            </div>

            <div style={{ gridColumn:"1/-1" }}>
              <label style={labelStyle}>Estrategia</label>
              <textarea name="estrategia" value={form.estrategia} onChange={handleChange} rows={2} style={{ ...inputStyle, resize:"vertical" }} />
            </div>
          </div>

          {/* SECCIÓN DE VALORES Y MÉTRICAS */}
          <div style={{ background:"rgba(0,0,0,0.2)", borderRadius:"8px", padding:"20px", marginBottom:"24px", border: '1px solid rgba(255,255,255,0.05)' }}>
            <p style={{ fontWeight:"bold", fontSize:"14px", color:"#fff", marginBottom:"16px", display: 'flex', alignItems: 'center', gap: '8px' }}><Activity size={16} color={color}/> Valores del indicador</p>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))", gap:"15px" }}>
              {[
                { name:"valor_inicial",  label:"Valor inicial",  color:"#3b82f6" },
                { name:"avance_anual",   label:"Avance anual",   color:"#94a3b8" },
                { name:"meta_anual",     label:"Meta anual",     color: color },
                { name:"meta_trianual",  label:"Meta trianual",  color:"#64748b" },
              ].map(f => (
                <div key={f.name}>
                  <label style={{ ...labelStyle, color: '#ccc' }}>
                    <span style={{ display:"inline-block", width:"8px", height:"8px", background:f.color, borderRadius:"50%", marginRight:"6px" }} />
                    {f.label}
                  </label>
                  <input name={f.name} type="number" value={form[f.name]} onChange={handleChange} style={{ ...inputStyle, fontWeight:"bold", background: 'rgba(255,255,255,0.05)' }} />
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginBottom:"20px" }}>
            <label style={labelStyle}>Análisis cualitativo</label>
            <textarea name="analisis_cualitativo" value={form.analisis_cualitativo} onChange={handleChange} rows={4} style={{ ...inputStyle, resize:"vertical" }} placeholder="Describe el progreso o contexto del indicador..." />
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"20px", marginBottom:"30px" }}>
            <div>
              <label style={labelStyle}>Medios de verificación</label>
              <textarea name="medios_verificacion" value={form.medios_verificacion} onChange={handleChange} rows={2} style={{ ...inputStyle, resize:"vertical" }} />
            </div>
            <div>
              <label style={labelStyle}>Supuestos</label>
              <textarea name="supuestos" value={form.supuestos} onChange={handleChange} rows={2} style={{ ...inputStyle, resize:"vertical" }} />
            </div>
          </div>

          <div style={{ display:"flex", gap:"12px", justifyContent:"flex-end" }}>
            <button onClick={() => { setVista("lista"); setEditando(null); setForm(FORM_VACIO) }} className="btn-secondary">Cancelar</button>
            <button onClick={handleGuardar} disabled={enviando} className="btn-primary" style={{ opacity: enviando ? 0.7 : 1 }}>
              {enviando ? "Guardando..." : editando ? "Actualizar Ficha" : "Guardar Ficha"}
            </button>
          </div>
        </div>
      )}

      {/* VISTA LISTADO Y DETALLES */}
      {vista === "lista" && (
        <div className="fade-in">
          
          {/* FILTROS */}
          <div style={{ display:"flex", gap:"15px", marginBottom:"20px", flexWrap:"wrap", background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <select value={filtroAnio ?? ""} onChange={e => setFiltroAnio(e.target.value===""?null:Number(e.target.value))} style={{ padding:"10px", borderRadius:"8px", border:"1px solid rgba(255,255,255,0.1)", background:"rgba(0,0,0,0.5)", color:"#fff", outline: 'none' }}>
              <option value="" style={{ color: '#000' }}>Todos los años</option>
              {aniosUnicos.map(a => <option key={a} value={a} style={{ color: '#000' }}>{a}</option>)}
            </select>
            
            <select value={filtroDep ?? ""} onChange={e => setFiltroDep(e.target.value===""?null:e.target.value)} style={{ padding:"10px", borderRadius:"8px", border:"1px solid rgba(255,255,255,0.1)", background:"rgba(0,0,0,0.5)", color:"#fff", flex: 1, minWidth: '250px', outline: 'none' }}>
              <option value="" style={{ color: '#000' }}>Todas las dependencias</option>
              {depsUnicas.map(d => <option key={d.id} value={d.id} style={{ color: '#000' }}>{d.name}</option>)}
            </select>
            
            {(filtroAnio||filtroDep) && (
              <button onClick={() => { setFiltroAnio(null); setFiltroDep(null) }} style={{ padding:"10px 16px", borderRadius:"8px", border:"1px solid rgba(255,255,255,0.2)", background:"transparent", color:"#fff", cursor:"pointer", fontWeight: 'bold' }}>✕ Limpiar</button>
            )}
            
            <div style={{ marginLeft:"auto", color: color, alignSelf:"center", fontWeight: 'bold', background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: '8px' }}>
              {fichasFiltradas.length} ficha{fichasFiltradas.length!==1?"s":""} encontradas
            </div>
          </div>

          <div style={{ display:"grid", gridTemplateColumns: fichaSel ? "1fr 1.5fr" : "1fr", gap:"25px", transition: 'all 0.3s' }}>

            {/* LISTA DE FICHAS (IZQUIERDA) */}
            <div style={{ display:"flex", flexDirection:"column", gap:"12px", maxHeight: '75vh', overflowY: 'auto', paddingRight: '5px' }} className="custom-scrollbar">
              {fichasFiltradas.length === 0 && (
                <div style={{ textAlign:"center", padding:"60px", color:"#666", background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
                  <Target size={48} style={{ margin: '0 auto 15px', opacity: 0.5 }} />
                  <p>No se encontraron fichas técnicas.</p>
                </div>
              )}
              {fichasFiltradas.map(f => (
                <div
                  key={f.id}
                  onClick={() => setFichaSel(fichaSel?.id===f.id ? null : f)}
                  style={{
                    background: fichaSel?.id===f.id ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.3)", 
                    borderRadius:"12px", padding:"16px",
                    border: `1px solid ${fichaSel?.id===f.id ? color : "rgba(255,255,255,0.1)"}`,
                    cursor:"pointer", transition:"all 0.2s"
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = color}
                  onMouseLeave={e => e.currentTarget.style.borderColor = fichaSel?.id===f.id ? color : "rgba(255,255,255,0.1)"}
                >
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                    <div style={{ flex:1, paddingRight: '10px' }}>
                      <p style={{ fontWeight:"bold", color:"#fff", margin:"0 0 6px", fontSize:"0.95rem", lineHeight: '1.3' }}>{f.nombre_indicador}</p>
                      <p style={{ color: color, fontSize:"0.75rem", margin:"0 0 4px", fontWeight:"bold", textTransform: 'uppercase' }}>{f.dependencia_nombre}</p>
                      <p style={{ color:"#888", fontSize:"0.75rem", margin:0 }}>{f.eje || "Sin eje"} • Año {f.anio}</p>
                    </div>
                    
                    <div style={{ display:"flex", gap:"8px", flexShrink:0 }}>
                      <button onClick={e => { e.stopPropagation(); abrirEditar(f) }} style={{ background:"rgba(59, 130, 246, 0.2)", color:"#60a5fa", border:"none", borderRadius:"6px", padding:"6px", cursor:"pointer" }} title="Editar"><Edit3 size={16}/></button>
                      <button onClick={e => { e.stopPropagation(); handleEliminar(f.id) }} style={{ background:"rgba(239, 68, 68, 0.2)", color:"#f87171", border:"none", borderRadius:"6px", padding:"6px", cursor:"pointer" }} title="Eliminar"><Trash2 size={16}/></button>
                    </div>
                  </div>
                  
                  <div style={{ display:"grid", gridTemplateColumns: 'repeat(4, 1fr)', gap:"8px", marginTop:"15px", background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
                    {[
                      { label:"Inicial", value:f.valor_inicial, color:"#3b82f6" },
                      { label:"Avance",  value:f.avance_anual,  color:"#94a3b8" },
                      { label:"Meta",    value:f.meta_anual,    color: color },
                      { label:"Trianual",value:f.meta_trianual, color:"#64748b" },
                    ].map((d,i) => (
                      <div key={i} style={{ textAlign:"center" }}>
                        <div style={{ fontSize:"14px", fontWeight:"bold", color: d.color }}>{Number(d.value||0)}</div>
                        <div style={{ fontSize:"10px", color:"#888", marginTop: '2px' }}>{d.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* DETALLES DE FICHA SELECCIONADA (DERECHA) */}
            {fichaSel && (
              <div className="glass-card fade-in" style={{ padding:"24px", alignSelf:"start", position:"sticky", top:"20px", maxHeight: '85vh', overflowY: 'auto' }}>

                <div style={{ background: color, margin:"-24px -24px 20px -24px", padding:"15px 24px", borderRadius:"12px 12px 0 0" }}>
                  <p style={{ color:"#000", fontWeight:"bold", fontSize:"12px", margin:"0 0 2px" }}>SISTEMA DE PLANEACIÓN MUNICIPAL</p>
                  <p style={{ color:"rgba(0,0,0,0.7)", fontSize:"11px", margin:0 }}>Ficha Técnica de Indicador • PMD 2024-2027</p>
                </div>

                <div style={{ marginBottom:"20px" }}>
                  <h3 style={{ color: '#fff', fontSize: '1.2rem', margin: '0 0 10px 0', lineHeight: '1.3' }}>{fichaSel.nombre_indicador}</h3>
                  <p style={{ color: color, fontSize: '0.85rem', fontWeight: 'bold', margin: 0 }}>{fichaSel.dependencia_nombre}</p>
                </div>

                {/* Info estructurada */}
                <div style={{ display: 'grid', gap: '10px', marginBottom: '20px', background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '8px' }}>
                  {[
                    ["Eje", fichaSel.eje],
                    ["Tema", fichaSel.tema],
                    ["Política Pública", fichaSel.politica_publica],
                    ["Objetivo", fichaSel.objetivo],
                    ["Estrategia", fichaSel.estrategia],
                  ].filter(([,v]) => v).map(([label, val]) => (
                    <div key={label} style={{ fontSize:"0.85rem", lineHeight: '1.4' }}>
                      <span style={{ fontWeight:"bold", color:"#888", display: 'block', marginBottom: '2px' }}>{label}:</span>
                      <span style={{ color:"#fff" }}>{val}</span>
                    </div>
                  ))}
                </div>

                {/* Gráfica Recharts adaptada a Dark Mode */}
                <div style={{ margin:"25px 0", background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px' }}>
                  <p style={{ color: '#aaa', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '15px', textAlign: 'center' }}>Comportamiento del Indicador ({fichaSel.anio})</p>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={datosGrafica} margin={{ top:20, right:10, left:-20, bottom:0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip 
                        formatter={(v) => [Number(v).toLocaleString(), "Valor"]} 
                        contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Bar dataKey="value" radius={[6,6,0,0]}>
                        {datosGrafica.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                        <LabelList dataKey="value" position="top" style={{ fill:"#fff", fontSize:"11px", fontWeight:"bold" }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Análisis Cualitativo */}
                {fichaSel.analisis_cualitativo && (
                  <div style={{ margin:"20px 0", padding:"15px", background:"rgba(59, 130, 246, 0.1)", borderRadius:"8px", borderLeft: `3px solid #3b82f6` }}>
                    <p style={{ fontWeight:"bold", fontSize:"0.8rem", color:"#60a5fa", margin:"0 0 8px 0" }}>Análisis Cualitativo</p>
                    <p style={{ fontSize:"0.85rem", color:"#ccc", margin:0, lineHeight:"1.6" }}>{fichaSel.analisis_cualitativo}</p>
                  </div>
                )}

                {/* Medios de verificación y Supuestos */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '25px' }}>
                  {[
                    ["Unidad de Medida", fichaSel.unidad_medida],
                    ["Medios de Verificación", fichaSel.medios_verificacion],
                    ["Supuestos", fichaSel.supuestos],
                  ].filter(([,v]) => v).map(([label, val]) => (
                    <div key={label} style={{ fontSize:"0.8rem", background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
                      <span style={{ fontWeight:"bold", color:"#888", display: 'block', marginBottom: '4px' }}>{label}</span>
                      <span style={{ color:"#ccc" }}>{val}</span>
                    </div>
                  ))}
                </div>

                {/* BOTONES DE EXPORTACIÓN */}
                <div style={{ display:"flex", gap:"10px", marginTop:"10px" }}>
                  <button
                    onClick={() => exportarFichaPDF(fichaSel)}
                    style={{ flex:1, background:"rgba(220, 38, 38, 0.15)", color:"#f87171", border:"1px solid rgba(220, 38, 38, 0.3)", borderRadius:"8px", padding:"12px", cursor:"pointer", fontWeight:"bold", fontSize:"0.8rem", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(220, 38, 38, 0.25)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(220, 38, 38, 0.15)'}
                  >
                    <FileText size={16}/> Descargar PDF
                  </button>
                  <button
                    onClick={() => exportarFichaExcel(fichaSel)}
                    style={{ flex:1, background:"rgba(22, 163, 74, 0.15)", color:"#4ade80", border:"1px solid rgba(22, 163, 74, 0.3)", borderRadius:"8px", padding:"12px", cursor:"pointer", fontWeight:"bold", fontSize:"0.8rem", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(22, 163, 74, 0.25)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(22, 163, 74, 0.15)'}
                  >
                    <FileSpreadsheet size={16}/> Descargar Excel
                  </button>
                </div>
                
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}