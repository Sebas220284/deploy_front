// src/views/modules/seguimiento/Notificaciones.jsx
import React, { useEffect, useState } from "react";
import { Bell, CheckCircle, XCircle, Clock, AlertTriangle, ArrowRight, Trash2, Calendar, Building2 } from "lucide-react";
import socket from "../../../services/socket"; // Ajusta la ruta de tu socket
import "../../../styles/DynamicForm.css";

const Notificaciones = ({ color = "#eab308", onNavigate }) => {
  const [notificaciones, setNotificaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Estado local para recordar notificaciones que el usuario "borró" de su vista
  const [borradas, setBorradas] = useState(() => {
    return JSON.parse(localStorage.getItem("notificaciones_borradas")) || [];
  });

  useEffect(() => {
    socket.emit("join_planeacion");

    const fetchNotificaciones = async () => {
      try {
        // Endpoint de producción de tus líneas pendientes
        const res = await fetch("https://sistema-planeacion-production.up.railway.app/api/lineas/pendientes");
        const data = await res.json();
        setNotificaciones(data);
      } catch (error) {
        console.error("Error cargando notificaciones:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotificaciones();

    // Socket de producción: Recibe nuevas notificaciones en tiempo real
    socket.on("nueva_linea_pendiente", (data) => {
      setNotificaciones((prev) => [data, ...prev]);
    });

    return () => {
      socket.off("nueva_linea_pendiente");
    };
  }, []);

  // Función para descartar la notificación visualmente (persiste tras recargar)
  const ocultarNotificacion = (id) => {
    const nuevasBorradas = [...borradas, id];
    setBorradas(nuevasBorradas);
    localStorage.setItem("notificaciones_borradas", JSON.stringify(nuevasBorradas));
  };

  // Función para ir directo a la dependencia
  const irARevisar = (dependenciaId) => {
    // Guarda el ID en localStorage para que el componente de Dependencias sepa cuál abrir (opcional si luego lo integras)
    localStorage.setItem("dependencia_auto_select", dependenciaId); 
    onNavigate("Dependencias"); // Te redirecciona a la vista de dependencias
  };

  // Filtrar las que el usuario ya ocultó
  const notificacionesVisibles = notificaciones.filter(n => !borradas.includes(n.id));

  // Badge Visual de los 4 estados
  const EstadoBadge = ({ estado }) => {
    const e = (estado || 'en revisión').toLowerCase();
    let bg, textColor, icon;
    
    if (e === 'verificado' || e === 'aprobado') { bg = 'rgba(22, 163, 74, 0.15)'; textColor = '#4ade80'; icon = <CheckCircle size={14}/>; }
    else if (e === 'rechazado') { bg = 'rgba(220, 38, 38, 0.15)'; textColor = '#f87171'; icon = <XCircle size={14}/>; }
    else if (e === 'con observación') { bg = 'rgba(234, 179, 8, 0.15)'; textColor = '#facc15'; icon = <AlertTriangle size={14}/>; }
    else { bg = 'rgba(59, 130, 246, 0.15)'; textColor = '#60a5fa'; icon = <Clock size={14}/>; } 

    return (
      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', background: bg, color: textColor, border: `1px solid ${textColor}40` }}>
        {icon} {e === 'aprobado' ? 'verificado' : e}
      </span>
    );
  };

  return (
    <div className="module-container fade-in" style={{ '--theme-color': color }}>
      
      {/* HEADER */}
      <div style={{ display: "flex", alignItems: "center", gap: "15px", marginBottom: "2.5rem" }}>
        <div style={{ background: `${color}20`, padding: '12px', borderRadius: '12px' }}>
          <Bell size={28} color={color} />
        </div>
        <div>
          <h2 style={{ color: "#fff", margin: 0, fontSize: '1.5rem' }}>Bandeja de Notificaciones</h2>
          <p style={{ color: "#94a3b8", fontSize: "0.9rem", margin: "4px 0 0 0" }}>
            Líneas de acción y avances pendientes de revisión
          </p>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
          <p>Cargando bandeja...</p>
        </div>
      ) : notificacionesVisibles.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
          <CheckCircle size={48} color={color} style={{ opacity: 0.5, marginBottom: '15px' }} />
          <h3 style={{ color: '#e2e8f0', margin: '0 0 8px 0' }}>Estás al día</h3>
          <p style={{ color: '#64748b', margin: 0 }}>No tienes líneas pendientes por revisar.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
          {notificacionesVisibles.map((notif) => {
            // Simulamos una fecha de recepción si la API no la trae (usando el ID como semilla o la fecha actual)
            const fechaRecibido = notif.fecha_envio ? new Date(notif.fecha_envio).toLocaleDateString("es-MX", { day: '2-digit', month: 'short', hour: '2-digit', minute:'2-digit' }) : new Date().toLocaleDateString("es-MX", { day: '2-digit', month: 'short', hour: '2-digit', minute:'2-digit' });

            return (
              <div key={notif.id} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 0, top: 0, width: '4px', height: '100%', background: color }}></div>
                
                {/* CABECERA DE LA CARD */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: color }}>
                    <Building2 size={16} />
                    <span style={{ fontWeight: 'bold', fontSize: '0.85rem', textTransform: 'uppercase' }}>{notif.dependencia || 'Dependencia'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#64748b', fontSize: '0.75rem' }}>
                    <Calendar size={12} />
                    {fechaRecibido}
                  </div>
                </div>

                {/* CONTENIDO (Línea de acción) */}
                <div style={{ background: 'rgba(0,0,0,0.3)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <p style={{ color: '#e2e8f0', margin: 0, fontSize: '0.9rem', lineHeight: '1.4' }}>
                    <strong style={{ color: '#fff' }}>Línea:</strong> {notif.lineas_accion || 'Actualización de metas del trimestre.'}
                  </p>
                </div>

                {/* FOOTER DE LA CARD (Estado y Botones) */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <EstadoBadge estado={notif.estado || "en revisión"} />
                  
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => ocultarNotificacion(notif.id)}
                      title="Ocultar notificación"
                      style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '8px', borderRadius: '8px', cursor: 'pointer', transition: '0.2s' }}
                      onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.4)' }}
                      onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)' }}
                    >
                      <Trash2 size={16} />
                    </button>
                    
                    <button 
                      onClick={() => irARevisar(notif.dependencia_id)} // Suponiendo que el notif trae dependencia_id
                      style={{ background: color, color: '#000', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', transition: '0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      Revisar <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notificaciones;