import React, { useState, useEffect } from "react";
import { Building2, ClipboardList, CheckSquare, CheckCircle, Hourglass, XCircle, Download, ShieldCheck, BarChart2, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { generarPDF } from "../../../utils/generarPDF";
import "../../../styles/DynamicForm.css";

const ReportesGlobales = ({ color = "#eab308" }) => {
  const [dependencias, setDependencias] = useState([]);
  const [trimestres, setTrimestres] = useState({});
  const [loading, setLoading] = useState(true);

  // Filtros del Dashboard
  const [filtroAnio, setFiltroAnio] = useState(2025);
  const [filtroTrimestre, setFiltroTrimestre] = useState("todos");
  const [filtroDep, setFiltroDep] = useState("todas");

  // Estados de Modales
  const [modalPDF, setModalPDF] = useState(false);
  const [configPDF, setConfigPDF] = useState({ anio: 2025, trimestre: 1, dependency_id: "" });
  const [modalHabilitar, setModalHabilitar] = useState(false);
  const [configHabilitar, setConfigHabilitar] = useState({ anio: 2025, trimestre: null, dependency_id: "" });

  const años = [2025, 2026];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const resDep = await fetch("https://sistema-planeacion-production.up.railway.app/api/planeacion/dashboard");
        const dataDep = await resDep.json();
        setDependencias(dataDep);

        // Recolectar todos los trimestres para hacer los cálculos
        const allTrimestres = {};
        const lineasIds = [];
        dataDep.forEach(dep => {
          const estrategias = dep.estrategias ? Object.values(dep.estrategias) : [];
          estrategias.forEach(est => est.lineas.forEach(l => lineasIds.push(l.id)));
        });

        // Hacemos fetch concurrente para mayor velocidad
        await Promise.all(lineasIds.map(async (id) => {
          const resT = await fetch(`https://sistema-planeacion-production.up.railway.app/api/trimestres/porLinea/${id}`);
          allTrimestres[id] = await resT.json();
        }));
        
        setTrimestres(allTrimestres);
      } catch (err) {
        console.error("Error cargando reportes:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // =========================================================================
  // 🚀 LÓGICA DE CÁLCULO DE KPIs Y GRÁFICAS (En tiempo real)
  // =========================================================================
  let sumProgramado = 0, sumEjecutado = 0;
  let countAprobados = 0, countPendientes = 0, countRechazados = 0;
  
  const chartAvances = [];
  const chartEstados = [];

  const depsFiltradas = filtroDep === 'todas' ? dependencias : dependencias.filter(d => d.id === filtroDep);

  depsFiltradas.forEach(dep => {
    let depProg = 0, depEjec = 0;
    let depAprob = 0, depPend = 0, depRech = 0;

    const estrategias = dep.estrategias ? Object.values(dep.estrategias) : [];
    estrategias.forEach(est => {
      est.lineas.forEach(linea => {
        const trimes = trimestres[linea.id] || [];
        trimes.forEach(t => {
          // Aplicar Filtros
          if (t.anio !== filtroAnio) return;
          if (filtroTrimestre !== 'todos' && t.trimestre !== Number(filtroTrimestre)) return;

          const val = Number(t.valor) || 0;
          if (t.tipo === 'programado') {
            sumProgramado += val;
            depProg += val;
          } else if (t.tipo === 'ejecutado') {
            sumEjecutado += val;
            depEjec += val;
          }

          // Contar estados (generalmente evaluamos los estados de revisión)
          const estado = (t.estado_revision || 'pendiente').toLowerCase();
          if (estado === 'aprobado' || estado === 'verificado') { countAprobados++; depAprob++; }
          else if (estado === 'rechazado') { countRechazados++; depRech++; }
          else { countPendientes++; depPend++; }
        });
      });
    });

    const shortName = dep.name.length > 20 ? dep.name.substring(0, 20) + '...' : dep.name;
    chartAvances.push({ name: shortName, Programado: depProg, Ejecutado: depEjec });
    chartEstados.push({ name: shortName, Aprobado: depAprob, Pendiente: depPend, Rechazado: depRech });
  });

  // Funciones de Modales Originales
  const descargarPDFGlobal = async () => {
    if (!configPDF.dependency_id) return alert("Por favor seleccione una dependencia");
    const dep = dependencias.find(d => d.id === configPDF.dependency_id);
    try {
      const res = await fetch(`https://sistema-planeacion-production.up.railway.app/api/pdf/datos/${configPDF.dependency_id}/${configPDF.anio}/${configPDF.trimestre}`);
      const data = await res.json();
      generarPDF(data, dep.name, configPDF.anio, configPDF.trimestre);
      setModalPDF(false);
    } catch (err) { alert("Error al generar el reporte PDF"); }
  };

  const habilitarPDF = async () => {
    if (!configHabilitar.dependency_id) return alert("Seleccione una dependencia");
    try {
      await fetch("https://sistema-planeacion-production.up.railway.app/api/pdf/habilitar", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dependency_id: configHabilitar.dependency_id, anio: configHabilitar.anio, trimestre: configHabilitar.trimestre ?? null, habilitado_por: null })
      });
      setModalHabilitar(false);
      alert(`✅ Reporte habilitado correctamente`);
    } catch (err) { alert("Error al habilitar el reporte"); }
  };

  if (loading) return (
    <div className="module-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <Loader2 className="lucide-spin" size={40} color={color} style={{ marginBottom: '15px' }} />
      <p style={{ color: '#94a3b8' }}>Procesando datos y calculando indicadores...</p>
    </div>
  );

  return (
    <div className="module-container fade-in" style={{ '--theme-color': color, paddingBottom: '2rem' }}>
      
      {/* HEADER Y BOTONES DE ACCIÓN */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: 'wrap', gap: "15px", marginBottom: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
          <div style={{ background: `${color}20`, padding: '12px', borderRadius: '12px' }}>
            <BarChart2 size={28} color={color} />
          </div>
          <div>
            <h2 style={{ color: "#fff", margin: 0, fontSize: '1.5rem' }}>Progreso de dependencias municipales</h2>
            <p style={{ color: "#94a3b8", fontSize: "0.9rem", margin: "4px 0 0 0" }}>Reportes Globales y Estadísticas</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => setModalHabilitar(true)} className="btn-secondary" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <ShieldCheck size={16} /> Habilitar PDF
          </button>
          <button onClick={() => setModalPDF(true)} className="btn-primary" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Download size={16} /> Exportar PDF
          </button>
        </div>
      </div>

      {/* BARRA DE FILTROS */}
      <div style={{ display: 'flex', gap: '15px', marginBottom: "2.5rem", background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', flexWrap: 'wrap' }}>
        
        {/* Filtro Año (Botones) */}
        <div style={{ display: "flex", gap: "8px", background: "rgba(0,0,0,0.3)", borderRadius: "10px", padding: "6px", border: '1px solid rgba(255,255,255,0.05)' }}>
          {años.map(a => (
            <button key={a} onClick={() => setAnioFiltro(a)} style={{ padding: '8px 20px', borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "700", fontSize: "14px", background: filtroAnio === a ? color : "transparent", color: filtroAnio === a ? "#000" : "#94a3b8", transition: "all 0.2s" }}>
              {a}
            </button>
          ))}
        </div>

        {/* Filtro Trimestre */}
        <select className="glass-input" value={filtroTrimestre} onChange={(e) => setFiltroTrimestre(e.target.value)} style={{ padding: '10px', fontSize: '13px', fontWeight: 'bold', outline: 'none', minWidth: '180px' }}>
          <option value="todos" style={{ color: '#000' }}>Todos los trimestres</option>
          <option value="1" style={{ color: '#000' }}>Trimestre 1</option>
          <option value="2" style={{ color: '#000' }}>Trimestre 2</option>
          <option value="3" style={{ color: '#000' }}>Trimestre 3</option>
          <option value="4" style={{ color: '#000' }}>Trimestre 4</option>
        </select>

        {/* Filtro Dependencia */}
        <select className="glass-input" value={filtroDep} onChange={(e) => setFiltroDep(e.target.value)} style={{ padding: '10px', fontSize: '13px', fontWeight: 'bold', outline: 'none', flex: 1, minWidth: '250px' }}>
          <option value="todas" style={{ color: '#000' }}>Todas las dependencias</option>
          {dependencias.map(d => <option key={d.id} value={d.id} style={{ color: '#000' }}>{d.name}</option>)}
        </select>
      </div>

      {/* 🚀 GRID DE TARJETAS KPI (Diseño de la imagen adaptado a Glassmorphism) 🚀 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        
        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #60a5fa' }}>
          <Building2 size={24} color="#60a5fa" style={{ marginBottom: '10px' }} />
          <h3 style={{ fontSize: '2rem', margin: 0, color: '#60a5fa' }}>{depsFiltradas.length}</h3>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>Dependencias activas</p>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #94a3b8' }}>
          <ClipboardList size={24} color="#94a3b8" style={{ marginBottom: '10px' }} />
          <h3 style={{ fontSize: '2rem', margin: 0, color: '#94a3b8' }}>{sumProgramado}</h3>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>Total programado</p>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #4ade80' }}>
          <CheckSquare size={24} color="#4ade80" style={{ marginBottom: '10px' }} />
          <h3 style={{ fontSize: '2rem', margin: 0, color: '#4ade80' }}>{sumEjecutado}</h3>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>Total ejecutado</p>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #22c55e' }}>
          <CheckCircle size={24} color="#22c55e" style={{ marginBottom: '10px' }} />
          <h3 style={{ fontSize: '2rem', margin: 0, color: '#22c55e' }}>{countAprobados}</h3>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>Registros verificados</p>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #facc15' }}>
          <Hourglass size={24} color="#facc15" style={{ marginBottom: '10px' }} />
          <h3 style={{ fontSize: '2rem', margin: 0, color: '#facc15' }}>{countPendientes}</h3>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>Registros pendientes</p>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid #f87171' }}>
          <XCircle size={24} color="#f87171" style={{ marginBottom: '10px' }} />
          <h3 style={{ fontSize: '2rem', margin: 0, color: '#f87171' }}>{countRechazados}</h3>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>Registros rechazados</p>
        </div>

      </div>

      {/* 🚀 GRÁFICAS RECHARTS 🚀 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '20px' }}>
        
        {/* Gráfica 1: Programado vs Ejecutado */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart2 size={18} color={color}/> Programado vs Ejecutado
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartAvances} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#888', fontSize: 10 }} angle={-25} textAnchor="end" />
              <YAxis tick={{ fill: '#888', fontSize: 11 }} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ background: '#0b0f19', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }} />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
              <Bar dataKey="Programado" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Ejecutado" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Gráfica 2: Estado de Revisiones (Stacked) */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ClipboardList size={18} color={color}/> Estado de Revisiones
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartEstados} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#888', fontSize: 10 }} angle={-25} textAnchor="end" />
              <YAxis tick={{ fill: '#888', fontSize: 11 }} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ background: '#0b0f19', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }} />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
              <Bar dataKey="Aprobado" stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Pendiente" stackId="a" fill="#facc15" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Rechazado" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* ================= MODALES ================= */}
      
      {/* Modal Exportar PDF */}
      {modalPDF && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <h3 style={{ color: '#fff', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Download size={20} color={color}/> Exportar PDF Global
            </h3>
            
            <div style={{ marginBottom: '15px' }}>
              <label style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 'bold' }}>DEPENDENCIA</label>
              <select className="glass-input" value={configPDF.dependency_id} onChange={e => setConfigPDF({...configPDF, dependency_id: e.target.value})} style={{ width: '100%', marginTop: '5px' }}>
                <option value="" style={{ color: '#000' }}>Seleccione dependencia...</option>
                {dependencias.map(d => <option key={d.id} value={d.id} style={{ color: '#000' }}>{d.name}</option>)}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '25px' }}>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 'bold' }}>AÑO</label>
                <select className="glass-input" value={configPDF.anio} onChange={e => setConfigPDF({...configPDF, anio: Number(e.target.value)})} style={{ width: '100%', marginTop: '5px' }}>
                  {años.map(a => <option key={a} value={a} style={{ color: '#000' }}>{a}</option>)}
                </select>
              </div>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 'bold' }}>TRIMESTRE</label>
                <select className="glass-input" value={configPDF.trimestre} onChange={e => setConfigPDF({...configPDF, trimestre: Number(e.target.value)})} style={{ width: '100%', marginTop: '5px' }}>
                  {[1,2,3,4].map(t => <option key={t} value={t} style={{ color: '#000' }}>Trimestre {t}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setModalPDF(false)} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancelar</button>
              <button onClick={descargarPDFGlobal} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Descargar PDF</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Habilitar Envío */}
      {modalHabilitar && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <h3 style={{ color: '#fff', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ShieldCheck size={20} color={color}/> Habilitar Envío de Reporte
            </h3>
            
            <div style={{ marginBottom: '15px' }}>
              <label style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 'bold' }}>DEPENDENCIA</label>
              <select className="glass-input" value={configHabilitar.dependency_id} onChange={e => setConfigHabilitar({...configHabilitar, dependency_id: e.target.value})} style={{ width: '100%', marginTop: '5px' }}>
                <option value="" style={{ color: '#000' }}>Seleccione dependencia...</option>
                {dependencias.map(d => <option key={d.id} value={d.id} style={{ color: '#000' }}>{d.name}</option>)}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '25px' }}>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 'bold' }}>AÑO</label>
                <select className="glass-input" value={configHabilitar.anio} onChange={e => setConfigHabilitar({...configHabilitar, anio: Number(e.target.value)})} style={{ width: '100%', marginTop: '5px' }}>
                  {años.map(a => <option key={a} value={a} style={{ color: '#000' }}>{a}</option>)}
                </select>
              </div>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 'bold' }}>PERIODO</label>
                <select className="glass-input" value={configHabilitar.trimestre ?? ""} onChange={e => setConfigHabilitar({...configHabilitar, trimestre: e.target.value === "" ? null : Number(e.target.value)})} style={{ width: '100%', marginTop: '5px' }}>
                  <option value="" style={{ color: '#000' }}>Año Completo (POA)</option>
                  {[1,2,3,4].map(t => <option key={t} value={t} style={{ color: '#000' }}>Trimestre {t}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setModalHabilitar(false)} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancelar</button>
              <button onClick={habilitarPDF} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Confirmar Habilitación</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ReportesGlobales;