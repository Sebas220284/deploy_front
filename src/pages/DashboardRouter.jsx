// src/views/DashboardRouter.jsx
import { useEffect, useState } from "react";
import DashboardDependencias from "./DashboardDependencias";
import DashboardPlaneacion from "./DashboardPlaneacion";
import { Loader2 } from "lucide-react"; 

export default function DashboardRouter() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setLoading(false);
      return;
    }

    fetch("https://sistema-planeacion-production.up.railway.app/api/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then(res => {
        if (!res.ok) throw new Error("Sesión inválida");
        return res.json();
      })
      .then(data => {
        setUser(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error en autenticación:", err);
        setLoading(false);
      });
  }, []);

  // 1. PANTALLA DE CARGA ELEGANTE
  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', justifyContent: 'center', alignItems: 'center', background: '#0b0f19', color: '#fff' }}>
        <Loader2 className="lucide-spin" size={40} color="#8b5cf6" style={{ marginBottom: '15px' }} />
        <p style={{ fontWeight: '600', color: '#94a3b8' }}>Cargando información del sistema...</p>
      </div>
    );
  }

  // 2. SIN AUTORIZACIÓN (Devuelve al login)
  if (!user) {
    window.location.href = "/";
    return null;
  }

  // 3. DEPENDENCIA: Va directo a su vista sin ver las tarjetas
  if (user.rol === "dependencias") {
    return <DashboardDependencias user={user} />;
  }

  // 4. CUALQUIER USUARIO INTERNO (Admin, Seguimiento, Estratégica, Inversión)
  // Como no es dependencia, lo mandamos al selector de módulos. 
  // DashboardPlaneacion se encargará de bloquear o habilitar las tarjetas según su correo.
  if (user.rol !== "dependencias") {
    return <DashboardPlaneacion user={user} />;
  }

  // Fallback de seguridad extremo
  return (
    <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', background: '#0b0f19', color: '#f87171' }}>
      <p>⚠️ Ocurrió un error con tu nivel de acceso.</p>
    </div>
  );
}