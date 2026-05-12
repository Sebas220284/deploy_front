import React, { useEffect, useState } from "react";
import { Layers, MapPin, FileText, Crosshair, ChevronRight, Activity } from "lucide-react";
import "../../../styles/DynamicForm.css"; // Tu CSS global de Glassmorphism

export default function AlineacionEstrategica({ color = "#2ecc71" }) {
  const [estrategiasPMD, setEstrategiasPMD] = useState([]);
  const [filtroEje, setFiltroEje] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. CARGAR DATOS (Lógica de producción)
  useEffect(() => {
    const cargarAlineacion = async () => {
      try {
        const res = await fetch("https://sistema-planeacion-production.up.railway.app/api/pmd/aprobados");
        const data = await res.json();
        setEstrategiasPMD(data);
      } catch (e) {
        console.error("Error cargando alineación", e);
      } finally {
        setLoading(false);
      }
    };
    cargarAlineacion();
  }, []);

  // 2. AGRUPACIÓN Y FILTRADO (Lógica de producción intacta)
  const ejesUnicos = [...new Set(estrategiasPMD.map(e => e.eje))];
  const filtradas = filtroEje ? estrategiasPMD.filter(e => e.eje === filtroEje) : estrategiasPMD;
  
  const porEje = filtradas.reduce((acc, e) => {
    if (!acc[e.eje]) acc[e.eje] = {};
    if (!acc[e.eje][e.tema]) acc[e.eje][e.tema] = {};
    if (!acc[e.eje][e.tema][e.politica_publica]) acc[e.eje][e.tema][e.politica_publica] = {};
    if (!acc[e.eje][e.tema][e.politica_publica][e.objetivo]) acc[e.eje][e.tema][e.politica_publica][e.objetivo] = [];
    if (!acc[e.eje][e.tema][e.politica_publica][e.objetivo].includes(e.estrategia)) {
      acc[e.eje][e.tema][e.politica_publica][e.objetivo].push(e.estrategia);
    }
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="module-container fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <p style={{ color: '#94a3b8' }}>Cargando estructura del PMD...</p>
      </div>
    );
  }

  return (
    <div className="module-container fade-in" style={{ '--theme-color': color }}>
      
      {/* HEADER */}
      <div style={{ display: "flex", alignItems: "center", gap: "15px", marginBottom: "2rem" }}>
        <div style={{ background: `${color}20`, padding: '12px', borderRadius: '12px' }}>
          <Layers size={28} color={color} />
        </div>
        <div>
          <h2 style={{ color: "#fff", margin: 0, fontSize: '1.5rem' }}>Alineación Estratégica PMD</h2>
          <p style={{ color: "#94a3b8", fontSize: "0.9rem", margin: "4px 0 0 0" }}>
            Explora la jerarquía y estructura del Plan Municipal de Desarrollo
          </p>
        </div>
      </div>

      {/* FILTROS (Pills en Glassmorphism) */}
      <div style={{ 
        display: "flex", flexWrap: "wrap", gap: "10px", 
        background: "rgba(255,255,255,0.02)", padding: "15px", 
        borderRadius: "12px", border: "1px solid rgba(255,255,255,0.05)",
        marginBottom: "2.5rem"
      }}>
        <button 
          className="glass-input"
          style={{ 
            background: filtroEje === null ? color : 'transparent', 
            color: filtroEje === null ? '#000' : '#fff',
            border: `1px solid ${color}50`, width: 'auto', padding: '8px 16px', fontWeight: 'bold', cursor: 'pointer'
          }} 
          onClick={() => setFiltroEje(null)}
        >
          Ver Todo ({estrategiasPMD.length} líneas)
        </button>
        
        {ejesUnicos.map(eje => (
          <button 
            key={eje} 
            className="glass-input"
            style={{ 
              background: filtroEje === eje ? color : 'rgba(0,0,0,0.3)', 
              color: filtroEje === eje ? '#000' : '#94a3b8',
              border: `1px solid ${filtroEje === eje ? color : 'rgba(255,255,255,0.1)'}`,
              width: 'auto', padding: '8px 16px', cursor: 'pointer', transition: 'all 0.2s'
            }}
            onClick={() => setFiltroEje(eje)} 
            title={eje}
          >
            {eje.length > 40 ? eje.substring(0, 40) + "..." : eje}
          </button>
        ))}
      </div>

      {/* ÁRBOL JERÁRQUICO */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        {Object.entries(porEje).map(([eje, temas]) => (
          
          /* NIVEL 1: EJE RECTOR */
          <div key={eje} className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
            <div style={{ background: 'rgba(0,0,0,0.4)', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: "20px 24px", borderLeft: `4px solid ${color}` }}>
              <span style={{ fontSize: "11px", color: color, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 'bold' }}>
                Eje Rector
              </span>
              <h3 style={{ margin: "5px 0 0 0", color: "#fff", fontSize: "1.2rem", lineHeight: '1.3' }}>{eje}</h3>
            </div>

            <div style={{ padding: '20px 24px' }}>
              {Object.entries(temas).map(([tema, politicas]) => (
                
                /* NIVEL 2: TEMA */
                <div key={tema} style={{ marginLeft: "10px", borderLeft: "2px solid rgba(248, 113, 113, 0.4)", paddingLeft: "20px", marginBottom: "20px" }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <MapPin size={16} color="#f87171" style={{ marginTop: '2px', flexShrink: 0 }}/>
                    <p style={{ color: "#fca5a5", fontWeight: "700", fontSize: "0.95rem", margin: 0, textTransform: "uppercase" }}>
                      TEMA: {tema}
                    </p>
                  </div>

                  {Object.entries(politicas).map(([politica, objetivos]) => (
                    
                    /* NIVEL 3: POLÍTICA PÚBLICA */
                    <div key={politica} style={{ marginLeft: "15px", borderLeft: "2px solid rgba(251, 191, 36, 0.4)", paddingLeft: "20px", marginTop: "15px" }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                        <FileText size={14} color="#fbbf24" style={{ marginTop: '2px', flexShrink: 0 }}/>
                        <p style={{ color: "#fcd34d", fontWeight: "600", fontSize: "0.9rem", margin: 0 }}>
                          POLÍTICA: {politica}
                        </p>
                      </div>

                      {Object.entries(objetivos).map(([objetivo, estrategias]) => (
                        
                        /* NIVEL 4: OBJETIVO */
                        <div key={objetivo} style={{ marginLeft: "15px", borderLeft: `2px solid ${color}60`, paddingLeft: "20px", marginTop: "15px" }}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                            <Crosshair size={14} color={color} style={{ marginTop: '2px', flexShrink: 0 }}/>
                            <p style={{ color: color, fontWeight: "600", fontSize: "0.85rem", margin: 0 }}>
                              OBJETIVO: {objetivo}
                            </p>
                          </div>

                          {/* NIVEL 5: ESTRATEGIAS (Grid de tarjetas pequeñas) */}
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "10px", marginTop: "12px" }}>
                            {estrategias.map((est, idx) => (
                              <div key={idx} style={{ 
                                background: "rgba(255,255,255,0.03)", 
                                border: "1px solid rgba(255,255,255,0.05)", 
                                padding: "12px 16px", 
                                borderRadius: "8px", 
                                fontSize: "0.85rem", 
                                color: "#e2e8f0", 
                                display: "flex", 
                                alignItems: "flex-start",
                                gap: "12px",
                                transition: "background 0.2s"
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                              >
                                <span style={{ background: `${color}20`, color: color, padding: '2px 6px', borderRadius: '4px', fontWeight: "bold", fontSize: '0.75rem', flexShrink: 0 }}>
                                  E{idx+1}
                                </span>
                                <span style={{ lineHeight: '1.4' }}>{est}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}