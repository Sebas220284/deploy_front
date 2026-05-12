// src/views/DashboardPlaneacion.jsx
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, TrendingUp, BarChart3, LayoutDashboard, Lock, LogOut, Eye } from 'lucide-react';
import WorkspacePlaneacion from './WorkspacePlaneacion'; 
import '../styles/DashboardPlaneacionRe.css';

const DashboardPlaneacion = ({ user }) => {
  const [selectedArea, setSelectedArea] = useState(() => {
    return localStorage.getItem("user_active_area") || null;
  });

  // 🚀 MATRIZ DE PERMISOS
  const obtenerPermisos = (usuario, areaCard) => {
    if (!usuario) return { acceso: false, soloLectura: true };

    const email = usuario.email;
    const rol = usuario.rol;

    if (rol === 'admin' || email === 'admin@sistema.com') {
      return { acceso: true, soloLectura: true };
    }
    if (email === 'planeacion@sistema.com') {
      return { acceso: true, soloLectura: areaCard !== 'seguimiento' };
    }
    if (email === 'estrategica@sistema.com') {
      return { acceso: areaCard === 'estrategica', soloLectura: false };
    }
    if (email === 'inversion@sistema.com') {
      return { acceso: areaCard === 'inversion', soloLectura: false };
    }

    return { acceso: false, soloLectura: true };
  };

  const handleSelection = (areaTarget) => {
    setSelectedArea(areaTarget);
    localStorage.setItem("user_active_area", areaTarget);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user_active_area");
    window.location.href = "/";
  };

  // PALETA DE COLORES
  const areaColors = {
    estrategica: '#22c55e', // Verde
    inversion: '#3b82f6',   // Azul
    seguimiento: '#eab308'  // Amarillo
  };

  // 🔥 RENDERIZADO DEL WORKSPACE 🔥
  if (selectedArea) {
    const permisosActuales = obtenerPermisos(user, selectedArea);
    return (
      <WorkspacePlaneacion 
        user={user} 
        area={selectedArea}
        color={areaColors[selectedArea]} 
        soloLectura={permisosActuales.soloLectura}
        onBack={() => {
          setSelectedArea(null);
          localStorage.removeItem("user_active_area");
        }}
      />
    );
  }

  // MÓDULOS (Sin descripciones, directo al grano)
  const modulos = [
    {
      id: 'estrategica',
      title: 'Planeación Estratégica',
      icon: Target,
      color: '#22c55e', 
      bgLight: 'rgba(34, 197, 94, 0.1)'
    },
    {
      id: 'inversion',
      title: 'Inversión Pública',
      icon: TrendingUp,
      color: '#3b82f6', 
      bgLight: 'rgba(59, 130, 246, 0.1)'
    },
    {
      id: 'seguimiento',
      title: 'Seguimiento y Evaluación',
      icon: BarChart3,
      color: '#eab308', 
      bgLight: 'rgba(234, 179, 8, 0.1)'
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
    exit: { opacity: 0, y: -20, transition: { duration: 0.2 } }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div 
        key="selector"
        className="dashboard-container dark-theme"
        variants={containerVariants}
        initial="hidden"
        animate="show"
        exit="exit"
      >
        <header className="top-banner">
          <div className="banner-content">
            <div className="logo-wrapper">
              <LayoutDashboard size={32} />
            </div>
            <div>
              <h1>Sistema de Planeación Municipal</h1>
              <p className="welcome-text">Bienvenido, <span className="highlight">{user.name || user.nombre}</span>. Seleccione su área.</p>
            </div>
          </div>
          
          <button className="btn-logout-custom" onClick={handleLogout}>
            <LogOut size={16} /> Cerrar Sesión
          </button>
        </header>

        <main className="cards-grid">
          {modulos.map((modulo) => {
            const permisos = obtenerPermisos(user, modulo.id);
            const accedo = permisos.acceso;
            const soloOjo = permisos.soloLectura && accedo; 
            const Icono = modulo.icon;

            return (
              <motion.section 
                key={modulo.id}
                variants={cardVariants}
                className={`nav-card ${!accedo ? 'locked' : ''}`}
                // Pasamos los colores como variables CSS para que el archivo CSS los use en el hover
                style={{ '--card-color': modulo.color, '--card-bg': modulo.bgLight }}
              >
                {/* CAJA CENTRAL (ICONO + TÍTULO) */}
                <div className="card-header-box">
                  <div className="card-icon">
                    <Icono size={48} strokeWidth={1.5} />
                  </div>
                  <h3>{modulo.title}</h3>
                </div>

                {/* BOTÓN INFERIOR */}
                <button 
                  className="card-btn"
                  disabled={!accedo}
                  onClick={() => handleSelection(modulo.id)}
                >
                  {accedo ? (
                    soloOjo ? <><Eye size={18}/> Visualizar Área &rarr;</> : <>Ingresar al Área &rarr;</>
                  ) : (
                    <><Lock size={16}/> Acceso Denegado</>
                  )}
                </button>
              </motion.section>
            );
          })}
        </main>
      </motion.div>
    </AnimatePresence>
  );
};

export default DashboardPlaneacion;