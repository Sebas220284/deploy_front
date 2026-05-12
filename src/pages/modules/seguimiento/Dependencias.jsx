// src/views/modules/comunes/Dependencias.jsx
import React, { useEffect, useState } from "react";
import { Building2, Search, ArrowRight, User, Mail, LayoutGrid, ArrowLeft, Trash2, CheckCircle, XCircle, Clock, AlertTriangle, BarChart2, CheckSquare } from "lucide-react";
import socket from "../../../services/socket";
import "../../../styles/DynamicForm.css";

const Dependencias = ({ color = "#8b5cf6", soloLectura }) => {
  const [dependencias, setDependencias] = useState([]);
  const [activa, setActiva] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [loading, setLoading] = useState(true);
  
  // Estados para la data de Producción
  const [trimestres, setTrimestres] = useState({});
  const [anioFiltro, setAnioFiltro] = useState(2025);
  
  // Estados para Filtros y Dropdowns
  const [estrategiaFiltroId, setEstrategiaFiltroId] = useState("todas");
  const [estadoDropdown, setEstadoDropdown] = useState({}); 
  const [estadosGuardados, setEstadosGuardados] = useState({}); 
  
  const años = [2025, 2026];

  useEffect(() => {
    socket.emit("join_planeacion");
    
    const fetchData = async () => {
      try {
        const resDep = await fetch("https://sistema-planeacion-production.up.railway.app/api/planeacion/dashboard");
        const data = await resDep.json();
        setDependencias(data);

        // Carga de trimestres (Igual a Producción)
        const allTrimestres = {};
        for (const dep of data) {
          const estrategias = dep.estrategias ? Object.values(dep.estrategias) : [];
          for (const est of estrategias) {
            for (const linea of est.lineas) {
              const resT = await fetch(`https://sistema-planeacion-production.up.railway.app/api/trimestres/porLinea/${linea.id}`);
              allTrimestres[linea.id] = await resT.json();
            }
          }
        }
        setTrimestres(allTrimestres);
      } catch (error) {
        console.error("Error cargando datos:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    socket.on("trimestre_actualizado", async (data) => {
      const res = await fetch(`https://sistema-planeacion-production.up.railway.app/api/trimestres/porLinea/${data.planning_id}`);
      const t = await res.json();
      setTrimestres((prev) => ({ ...prev, [data.planning_id]: t }));
    });

    return () => {
      socket.off("trimestre_actualizado");
    };
  }, []);

  // Lógica matemática (Igual a Producción)
  const getValor = (planning_id, anio, trimestre, tipo) => {
    const lista = trimestres[planning_id] || [];
    return lista.find((t) => t.anio === anio && t.trimestre === trimestre && t.tipo === tipo)?.valor ?? "-";
  };

  const sumar = (planning_id, anio, tipo) =>
    [1, 2, 3, 4].reduce((acc, t) => acc + (Number(getValor(planning_id, anio, t, tipo)) || 0), 0);

  const eliminarLineaDeAccion = async (lineaId) => {
    const confirmar = window.confirm("¿Estás seguro de que deseas eliminar esta línea de acción permanentemente?");
    if (!confirmar) return;
    try {
      const res = await fetch(`https://sistema-planeacion-production.up.railway.app/api/lineas/eliminar/${lineaId}`, { method: "DELETE" });
      if (res.ok) {
        setDependencias((prev) =>
          prev.map((dep) => {
            if (dep.id === activa) {
              const nuevasEstrategias = { ...dep.estrategias };
              Object.keys(nuevasEstrategias).forEach((key) => {
                nuevasEstrategias[key].lineas = nuevasEstrategias[key].lineas.filter((l) => l.id !== lineaId);
              });
              return { ...dep, estrategias: nuevasEstrategias };
            }
            return dep;
          })
        );
      }
    } catch (error) { console.error("Error eliminando línea:", error); }
  };

  const enviarEstadoLinea = async (lineaId) => {
    const nuevoEstado = estadoDropdown[lineaId] || "en revisión";
    try {
      // AQUÍ VA TU LLAMADO A LA API REAL:
      // await fetch(`https://sistema-planeacion-production.up.railway.app/api/lineas/estado/${lineaId}`, {
      //   method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ estado: nuevoEstado }),
      // });
      setEstadosGuardados(prev => ({ ...prev, [lineaId]: nuevoEstado }));
      alert(`Estado actualizado a: ${nuevoEstado.toUpperCase()}`);
    } catch (error) {
      alert("Error al actualizar el estado");
    }
  };

  const EstadoLineaBadge = ({ estado }) => {
    const e = (estado || 'en revisión').toLowerCase();
    let bg, textColor, icon;
    
    if (e === 'verificado') { bg = 'rgba(22, 163, 74, 0.15)'; textColor = '#4ade80'; icon = <CheckCircle size={12}/>; }
    else if (e === 'rechazado') { bg = 'rgba(220, 38, 38, 0.15)'; textColor = '#f87171'; icon = <XCircle size={12}/>; }
    else if (e === 'con observación') { bg = 'rgba(234, 179, 8, 0.15)'; textColor = '#facc15'; icon = <AlertTriangle size={12}/>; }
    else { bg = 'rgba(59, 130, 246, 0.15)'; textColor = '#60a5fa'; icon = <Clock size={12}/>; } 

    return (
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', padding: '6px 12px', borderRadius: '999px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', background: bg, color: textColor, border: `1px solid ${textColor}40`, whiteSpace: 'nowrap' }}>
        {icon} {e}
      </span>
    );
  };

  const dependenciaSeleccionada = dependencias.find((d) => d.id === activa);
  const filtradas = dependencias.filter(dep => dep.name.toLowerCase().includes(busqueda.toLowerCase()));

  useEffect(() => {
    if (dependenciaSeleccionada) {
      setEstrategiaFiltroId("todas");
    }
  }, [dependenciaSeleccionada]);

  // 🔹 VISTA DETALLE: POA DE LA DEPENDENCIA 🔹
  if (activa && dependenciaSeleccionada) {
    let lineasAMostrar = [];
    if (estrategiaFiltroId === "todas") {
      Object.values(dependenciaSeleccionada.estrategias || {}).forEach(est => {
        if (est.lineas) lineasAMostrar.push(...est.lineas);
      });
    } else {
      const estSeleccionada = dependenciaSeleccionada.estrategias[estrategiaFiltroId];
      if (estSeleccionada && estSeleccionada.lineas) {
        lineasAMostrar = estSeleccionada.lineas;
      }
    }

    return (
      <div className="fade-in" style={{ '--theme-color': color, paddingBottom: '3rem' }}>
        
        {/* Cabecera Superior */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <button onClick={() => setActiva(null)} className="btn-secondary" style={{ padding: '8px 12px' }}>
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 style={{ color: '#fff', margin: 0, fontSize: '1.4rem' }}>{dependenciaSeleccionada.name}</h2>
              <p style={{ color: "var(--theme-color)", fontSize: '0.85rem', margin: 0, fontWeight: 'bold' }}>Programa Operativo Anual</p>
            </div>
          </div>
        </div>

        {/* 🚀 PANEL UNIFICADO DE FILTROS (Estrategia y Año) 🚀 */}
        <div style={{ 
          display: 'flex', gap: '20px', marginBottom: "2.5rem", background: 'rgba(255,255,255,0.02)', 
          padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', flexWrap: 'wrap' 
        }}>
          
          {/* Filtro: Estrategia */}
          <div style={{ flex: 1, minWidth: '280px' }}>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>
              Filtro de Estrategias
            </label>
            <select 
              className="glass-input"
              value={estrategiaFiltroId}
              onChange={(e) => setEstrategiaFiltroId(e.target.value)}
              style={{ width: '100%', padding: '14px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', outline: 'none' }}
            >
              <option value="todas" style={{ color: '#000', fontWeight: 'bold' }}>
                Selecciona una estrategia
              </option>
              {Object.values(dependenciaSeleccionada.estrategias || {}).map((est) => (
                <option key={est.id} value={est.id} style={{ color: '#000' }}>
                  {est.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro: Año de Evaluación */}
          <div style={{ minWidth: '200px' }}>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>
              Año de Evaluación
            </label>
            <div style={{ display: "flex", gap: "8px", background: "rgba(0,0,0,0.3)", borderRadius: "10px", padding: "6px", border: '1px solid rgba(255,255,255,0.05)', height: '50px' }}>
              {años.map(a => (
                <button 
                  key={a} 
                  onClick={() => setAnioFiltro(a)} 
                  style={{ 
                    flex: 1, borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "700", fontSize: "14px", 
                    background: anioFiltro === a ? "var(--theme-color)" : "transparent", 
                    color: anioFiltro === a ? "#000" : "#94a3b8", transition: "all 0.2s" 
                  }}>
                  {a}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* 🚀 TABLA ÚNICA UNIFICADA 🚀 */}
        {lineasAMostrar.length > 0 ? (
          <div className="glass-table-container fade-in">
            <table className="glass-table" style={{ width: "100%" }}>
              <thead>
                <tr>
                  {!soloLectura && <th rowSpan="2" style={{ width: "50px" }}>Acción</th>}
                  <th rowSpan="2" style={{ width: "40px" }}>#</th>
                  <th rowSpan="2" style={{ textAlign: "left", minWidth: "250px" }}>Línea de Acción</th>
                  
                  <th colSpan="5" className="group-header" style={{ borderLeft: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <BarChart2 size={16} /> Programado {anioFiltro}
                    </div>
                  </th>
                  <th colSpan="5" className="group-header" style={{ borderLeft: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      <CheckSquare size={16} /> Ejecutado {anioFiltro}
                    </div>
                  </th>
                  
                  <th rowSpan="2" style={{ borderLeft: '1px solid rgba(255,255,255,0.1)', minWidth: '220px' }}>Estado de Revisión</th>
                </tr>
                <tr>
                  <th style={{ borderLeft: '1px solid rgba(255,255,255,0.1)' }}>T1</th><th>T2</th><th>T3</th><th>T4</th><th style={{color: '#fff'}}>Total</th>
                  <th style={{ borderLeft: '1px solid rgba(255,255,255,0.1)' }}>T1</th><th>T2</th><th>T3</th><th>T4</th><th style={{color: '#fff'}}>Total</th>
                </tr>
              </thead>
              <tbody>
                {lineasAMostrar.map((linea, i) => (
                  <tr key={linea.id}>
                    {!soloLectura && (
                      <td style={{ textAlign: "center" }}>
                        <button onClick={() => eliminarLineaDeAccion(linea.id)} style={{ background: "rgba(239, 68, 68, 0.15)", color: "#f87171", border: "none", padding: "6px", borderRadius: "6px", cursor: "pointer", transition: '0.2s' }}>
                          <Trash2 size={16}/>
                        </button>
                      </td>
                    )}
                    
                    <td style={{ textAlign: "center", fontWeight: "bold", color: "#64748b" }}>{i + 1}</td>
                    <td style={{ textAlign: "left", fontSize: "12px", lineHeight: "1.4" }}>{linea.lineas_accion}</td>
                    
                    {/* PROGRAMADO Y EJECUTADO LÓGICA (Por anioFiltro) */}
                    {[{ tipo: "programado" }, { tipo: "ejecutado" }].map(({ tipo }) => (
                      <React.Fragment key={`${tipo}-${linea.id}`}>
                        <td style={{ borderLeft: '1px solid rgba(255,255,255,0.05)', textAlign: "center" }}>{getValor(linea.id, anioFiltro, 1, tipo)}</td>
                        <td style={{ textAlign: "center" }}>{getValor(linea.id, anioFiltro, 2, tipo)}</td>
                        <td style={{ textAlign: "center" }}>{getValor(linea.id, anioFiltro, 3, tipo)}</td>
                        <td style={{ textAlign: "center" }}>{getValor(linea.id, anioFiltro, 4, tipo)}</td>
                        <td style={{ textAlign: "center", fontWeight: "bold", color: "var(--theme-color)", background: 'rgba(255,255,255,0.02)' }}>{sumar(linea.id, anioFiltro, tipo)}</td>
                      </React.Fragment>
                    ))}

                    <td style={{ padding: '10px', borderLeft: '1px solid rgba(255,255,255,0.05)' }}>
                      {!soloLectura ? (
                        <div style={{ display: "flex", gap: "8px", alignItems: "center", justifyContent: "center" }}>
                          <select 
                            className="glass-input" 
                            value={estadoDropdown[linea.id] || estadosGuardados[linea.id] || linea.estado || "en revisión"}
                            onChange={(e) => setEstadoDropdown(prev => ({ ...prev, [linea.id]: e.target.value }))}
                            style={{ padding: "8px", fontSize: "11px", minWidth: "130px", outline: 'none' }}
                          >
                            <option value="verificado" style={{ color: "#000" }}>Verificado</option>
                            <option value="rechazado" style={{ color: "#000" }}>Rechazado</option>
                            <option value="en revisión" style={{ color: "#000" }}>En revisión</option>
                            <option value="con observación" style={{ color: "#000" }}>Con observación</option>
                          </select>
                          <button 
                            className="btn-primary" 
                            onClick={() => enviarEstadoLinea(linea.id)}
                            style={{ padding: "8px 14px", fontSize: "11px", whiteSpace: "nowrap" }}
                          >
                            Enviar estado
                          </button>
                        </div>
                      ) : (
                        <EstadoLineaBadge estado={estadosGuardados[linea.id] || linea.estado || "en revisión"} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '60px', color: '#64748b', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
            <p>No hay líneas de acción registradas para esta selección.</p>
          </div>
        )}
      </div>
    );
  }

  // 🔹 VISTA DIRECTORIO (Buscador y Tarjetas) 🔹
  return (
    <div className="module-container fade-in" style={{ '--theme-color': color }}>
      
      <style>
        {`
          .dep-card-custom {
            padding: 24px;
            cursor: pointer;
            position: relative;
            overflow: hidden;
            background: rgba(15, 23, 42, 0.6);
            border: 1px solid rgba(255, 255, 255, 0.05);
            border-radius: 16px;
            transition: all 0.3s ease;
          }
          .dep-card-custom:hover {
            border-color: var(--theme-color);
            background: rgba(255, 255, 255, 0.05);
            transform: translateY(-3px);
            box-shadow: 0 10px 30px -10px var(--theme-color);
          }
          .dep-card-stripe {
            position: absolute;
            top: 0;
            left: 0;
            width: 4px;
            height: 100%;
            background: var(--theme-color);
          }
        `}
      </style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: `var(--theme-color)`, padding: '10px', borderRadius: '12px', opacity: 0.8 }}>
            <Building2 size={28} color="#000" />
          </div>
          <div>
            <h2 style={{ color: '#fff', margin: 0 }}>Directorio de Dependencias</h2>
            <p style={{ color: '#888', fontSize: '0.85rem', margin: '4px 0 0 0' }}>Administración y monitoreo de instituciones municipales</p>
          </div>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '350px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <input 
            type="text" 
            placeholder="Buscar dependencia..." 
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="glass-input"
            style={{ paddingLeft: '40px', borderRadius: '12px' }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '100px', color: '#64748b' }}>
          <p>Cargando instituciones del sistema...</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {filtradas.length > 0 ? filtradas.map((dep) => (
            <div key={dep.id} onClick={() => setActiva(dep.id)} className="dep-card-custom">
              <div className="dep-card-stripe"></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                <h3 style={{ color: '#fff', fontSize: '1.1rem', margin: 0, paddingRight: '10px', lineHeight: '1.3' }}>{dep.name}</h3>
                <div style={{ color: "var(--theme-color)" }}><ArrowRight size={20} /></div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '0.8rem' }}><User size={14} /><span>{dep.titular || "Titular no asignado"}</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '0.75rem' }}><Mail size={14} /><span>{dep.email_contacto || "contacto@municipio.gob.mx"}</span></div>
              </div>
              <div style={{ marginTop: '20px', paddingTop: '15px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.7rem', color: '#475569', fontWeight: 'bold', textTransform: 'uppercase' }}>ID: {dep.id.split('-')[0]}</span>
                <span className="badge badge-revision" style={{ fontSize: '0.65rem' }}>{Object.keys(dep.estrategias || {}).length} Estrategias</span>
              </div>
            </div>
          )) : (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px', color: '#64748b' }}>
              <LayoutGrid size={48} style={{ margin: '0 auto 15px', opacity: 0.2 }} />
              <p>No se encontraron dependencias con ese nombre.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dependencias;