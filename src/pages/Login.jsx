import { motion } from "framer-motion";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useLogin } from "../hooks/useLogin";
import "../styles/login.css";

export default function Login() {
  const { 
    register, handleSubmit, errors, isSubmitting, 
    error, showPassword, togglePassword 
  } = useLogin();

  return (
    <div className="login-wrapper"> 
      {/* Panel Izquierdo (Decorativo) */}
      <div className="login-left">
        <div className="overlay"></div>
        <motion.div
          className="login-left-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h2>Sistema de Planeación</h2>
        </motion.div>
      </div>

      {/* Panel Derecho (Formulario) */}
      <div className="login-right"> 
        <motion.div
          className="login-card"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          <div className="login-header">
            <h1>Bienvenido de nuevo</h1>
            <p>Ingresa tus credenciales para continuar</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Correo Electrónico / Usuario</label>
              <input 
                type="text" 
                placeholder="ejemplo@correo.com" 
                {...register("email")} 
              />
              {errors.email && <p className="error">{errors.email.message}</p>}
            </div>

            <div className="input-group password-group">
              <label>Contraseña</label>
              <div className="password-input-wrapper">
                <input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Insertar contraseña" 
                  {...register("password")} 
                />
                <button type="button" className="eye-btn" onClick={togglePassword}>
                  {showPassword ? <FaEyeSlash size={18}/> : <FaEye size={18}/>}
                </button>
              </div>
              {errors.password && <p className="error">{errors.password.message}</p>}
            </div>

            {error && <div className="error-alert">{error}</div>}

            <button type="submit" className="btn-submit" disabled={isSubmitting}>
              {isSubmitting ? <span className="loader"></span> : "Iniciar Sesión"}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}