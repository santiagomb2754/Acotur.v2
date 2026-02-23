'use client';
import "./globals.css";
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link'; 
import Script from 'next/script'; 

export default function RootLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [timeActive, setTimeActive] = useState("00:00:00");
  const [formSubmitting, setFormSubmitting] = useState(false);
  
  // Estado para el menú lateral
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // En escritorio arranca abierto
  const [isMobile, setIsMobile] = useState(false);

  // Estados para archivos visuales
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedMode, setSelectedMode] = useState(null);
  
  const formRef = useRef(null);

  const TawkToChat = (
    <Script id="tawk-to-script" strategy="afterInteractive">
      {`
        var Tawk_API=Tawk_API||{};
        
        // 1. Forzar idioma a Español
        Tawk_API.lang = 'es'; 
        
        // 2. Mantener la sesión entre ristra.co y acotur.ristra.co
        Tawk_API.cookieDomain = '.ristra.co'; 

        var Tawk_LoadStart=new Date();
        (function(){
          var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
          s1.async=true;
          s1.src='https://embed.tawk.to/696551b78167de198716f509/1jepsedph';
          s1.charset='UTF-8';
          s1.setAttribute('crossorigin','*');
          s0.parentNode.insertBefore(s1,s0);
        })();
      `}
    </Script>
  );

  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem('usuario_asamblea');
    if (storedUser) {
      setUsuario(JSON.parse(storedUser));
    } else if (pathname !== '/login') {
      router.push('/login');
    }

    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsMobile(true);
        setIsSidebarOpen(false);
      } else {
        setIsMobile(false);
        setIsSidebarOpen(true);
      }
    };

    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [pathname, router]);

  useEffect(() => {
    if (!usuario || !usuario.id) return;
    if (pathname === '/login') return; 

    const fetchFreshData = async () => {
      try {
        const res = await fetch('/api/usuarios'); 
        if (res.ok) {
            const users = await res.json();
            const me = users.find(u => u.id === usuario.id);
            
            if (me) {
               if (me.estado === 'Offline') {
                   localStorage.removeItem('usuario_asamblea');
                   setUsuario(null);
                   alert("Tu sesión ha sido finalizada por el administrador.");
                   window.location.href = '/login'; 
                   return;
               }

               const changed = 
                  me.ultimo_login !== usuario.ultimo_login || 
                  me.estado !== usuario.estado || 
                  me.registro_completado !== usuario.registro_completado;
               
               if (changed) {
                  setUsuario(prev => ({ ...prev, ...me }));
                  localStorage.setItem('usuario_asamblea', JSON.stringify({ ...usuario, ...me }));
               }
            } else {
               localStorage.removeItem('usuario_asamblea');
               window.location.href = '/login';
            }
        }
      } catch (error) { console.error("Error sync", error); }
    };
    
    fetchFreshData();
    const syncer = setInterval(fetchFreshData, 5000); 
    return () => clearInterval(syncer);
  }, [usuario, pathname]); 

  useEffect(() => {
    let interval;
    const MAX_SESSION_MS = 8 * 60 * 60 * 1000; 
    if (usuario && usuario.ultimo_login && usuario.estado === 'Online') {
      interval = setInterval(() => {
        const start = new Date(usuario.ultimo_login).getTime();
        const now = new Date().getTime();
        const diff = now - start;
        if (diff > MAX_SESSION_MS) {
            clearInterval(interval);
            handleLogout();
            alert("Tu sesión ha expirado por inactividad.");
            return;
        }
        if (diff >= 0) {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          const h = hours < 10 ? "0" + hours : hours;
          const m = minutes < 10 ? "0" + minutes : minutes;
          const s = seconds < 10 ? "0" + seconds : seconds;
          setTimeActive(`${h}:${m}:${s}`);
        } else { setTimeActive("00:00:00"); }
      }, 1000); 
    } else { setTimeActive("00:00:00"); }
    return () => clearInterval(interval);
  }, [usuario]); 

  const handleLogout = async () => {
    if (usuario && usuario.id) {
      try {
        await fetch('/api/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: usuario.id })
        });
      } catch (error) { console.error(error); }
    }
    localStorage.removeItem('usuario_asamblea');
    setUsuario(null);
    setTimeActive("00:00:00"); 
    router.push('/login');
  };

  const handleFileChange = (e) => {
      if (e.target.files) {
          setSelectedFiles(Array.from(e.target.files));
      }
  };

  const handleAttendanceSubmit = async (e) => {
      e.preventDefault();
      const formData = new FormData(formRef.current);
      
      if(!formData.get('nombre_empresa') || !formData.get('nit') || !formData.get('celular') || !formData.get('modo_asistencia')){
          alert("Por favor completa todos los campos obligatorios marcados con *");
          return;
      }

      setFormSubmitting(true);
      formData.append('userId', usuario.id);
      const modo = formData.get('modo_asistencia');

      try {
          const res = await fetch('/api/asistencia', {
              method: 'POST',
              body: formData
          });
          
          if (res.ok) {
              const data = await res.json();
              const updatedUser = { ...usuario, registro_completado: 1, modo_asistencia: modo };
              setUsuario(updatedUser);
              localStorage.setItem('usuario_asamblea', JSON.stringify(updatedUser));
              alert("Registro completado. Bienvenido a la Asamblea.");
          } else {
              const err = await res.json();
              alert("Error: " + (err.error || "No se pudo guardar"));
          }
      } catch (error) {
          console.error(error);
          alert("Error de conexión");
      }
      setFormSubmitting(false);
  };

  if (!mounted) return <html lang="es" suppressHydrationWarning><body suppressHydrationWarning></body></html>;

  const isAdmin = usuario?.rol === 'Admin' || usuario?.rol === 'admin';

  if (pathname === '/login') {
    return (
      <html lang="es" suppressHydrationWarning>
        <body suppressHydrationWarning className="bg-gray-900 font-sans h-screen flex justify-center items-center">
            {children}
            {!isAdmin && TawkToChat} 
        </body>
      </html>
    );
  }

  const showAttendanceForm = !isAdmin && usuario && (!usuario.registro_completado || usuario.registro_completado === 0);

  if (showAttendanceForm) {
      return (
        <html lang="es" suppressHydrationWarning>
          <body suppressHydrationWarning className="bg-gradient-to-br from-[#2c3010] to-[#4f532a] min-h-screen flex items-center justify-center p-4 md:p-8 font-sans">
              <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-fade-in-up">
                  <div className="bg-[#3a3d1e] p-8 text-center relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                      <h1 className="text-3xl font-bold text-white tracking-wide relative z-10 uppercase">Registro de Asistencia</h1>
                      <p className="text-[#dce0c5] text-sm mt-2 relative z-10 font-medium tracking-wider">ASAMBLEA GENERAL ORDINARIA 2026</p>
                  </div>
                  
                  <div className="p-8 md:p-10 bg-[#f9fafb]">
                      <div className="bg-[#fffbeb] border-l-4 border-[#d97706] p-4 mb-8 rounded-r-lg shadow-sm">
                          <div className="flex items-start">
                              <div className="flex-shrink-0">
                                  <svg className="h-5 w-5 text-[#d97706]" viewBox="0 0 20 20" fill="currentColor">
                                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                              </div>
                              <div className="ml-3">
                                  <h3 className="text-sm font-bold text-[#92400e] uppercase">Información Importante sobre Votación</h3>
                                  <div className="mt-1 text-xs text-[#b45309] text-justify leading-relaxed">
                                      Los asociados inactivos podrán asistir a la Asamblea con fines informativos; sin embargo, <span className="font-bold">únicamente los asociados activos tendrán derecho a voto</span>.
                                  </div>
                              </div>
                          </div>
                      </div>

                      <form ref={formRef} onSubmit={handleAttendanceSubmit} className="space-y-8">
                          {/* SECCION 1 */}
                          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                              <h4 className="text-sm font-bold text-[#4f532a] uppercase tracking-wider mb-4 border-b pb-2 flex items-center gap-2">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                                  Datos del Asociado
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div className="relative group">
                                      <label className="block text-xs font-bold text-gray-500 mb-1 ml-1">Empresa <span className="text-red-500">*</span></label>
                                      <input type="text" name="nombre_empresa" defaultValue={usuario.nombre_empresa} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-[#f9fafb] focus:bg-white focus:ring-2 focus:ring-[#4f532a] outline-none font-semibold text-gray-700" required />
                                  </div>
                                  <div className="relative group">
                                      <label className="block text-xs font-bold text-gray-500 mb-1 ml-1">Representante Legal <span className="text-red-500">*</span></label>
                                      <input type="text" name="nombre_representante" defaultValue={usuario.nombre} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-[#f9fafb] focus:bg-white focus:ring-2 focus:ring-[#4f532a] outline-none font-semibold text-gray-700" required />
                                  </div>
                                  <div>
                                      <label className="block text-xs font-bold text-gray-500 mb-1 ml-1">NIT <span className="text-red-500">*</span></label>
                                      <input type="text" name="nit" defaultValue={usuario.nit} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-[#f9fafb] focus:bg-white focus:ring-2 focus:ring-[#4f532a] outline-none font-semibold text-gray-700" required />
                                  </div>
                                  <div>
                                      <label className="block text-xs font-bold text-gray-500 mb-1 ml-1">Email <span className="text-red-500">*</span></label>
                                      <input type="email" name="email" defaultValue={usuario.email} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-[#f9fafb] focus:bg-white focus:ring-2 focus:ring-[#4f532a] outline-none font-semibold text-gray-700" required />
                                  </div>
                                  <div className="md:col-span-2">
                                      <label className="block text-xs font-bold text-gray-500 mb-1 ml-1">Celular de Contacto <span className="text-red-500">*</span></label>
                                      <input type="tel" name="celular" placeholder="Ej: 300 123 4567" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#4f532a] outline-none" required />
                                  </div>
                              </div>
                          </div>

                          {/* SECCION 2 */}
                          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 relative overflow-hidden">
                             <div className="absolute top-0 left-0 w-1 h-full bg-[#4f532a]"></div>
                             <h4 className="text-sm font-bold text-[#4f532a] uppercase tracking-wider mb-4 border-b pb-2 flex items-center gap-2">
                                 Datos de quien asiste (Si es diferente)
                             </h4>
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div><label className="block text-xs font-bold text-gray-400 mb-1 ml-1">Nombre Asistente</label><input type="text" name="nombre_asistente" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-[#4f532a] outline-none" /></div>
                                <div><label className="block text-xs font-bold text-gray-400 mb-1 ml-1">Cédula</label><input type="text" name="cedula_asistente" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-[#4f532a] outline-none" /></div>
                                <div><label className="block text-xs font-bold text-gray-400 mb-1 ml-1">Celular</label><input type="tel" name="celular_asistente" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-[#4f532a] outline-none" /></div>
                             </div>
                          </div>

                          {/* SECCION 3 */}
                          <div>
                              <label className="block text-sm font-bold text-slate-700 uppercase mb-3 text-center tracking-wider">¿Cómo asistirás a la asamblea? <span className="text-red-500">*</span></label>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                                  <label className={`relative flex flex-col items-center p-4 md:p-6 border-2 rounded-xl cursor-pointer transition-all duration-300 hover:shadow-lg ${selectedMode === 'Virtual' ? 'border-[#4f532a] bg-[#f7f8f0] shadow-md transform scale-[1.02]' : 'border-gray-200 bg-white hover:border-[#9ba17b]'}`}>
                                      <input type="radio" name="modo_asistencia" value="Virtual" className="sr-only" required onChange={() => setSelectedMode('Virtual')} />
                                      <div className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center mb-2 md:mb-3 text-xl md:text-2xl ${selectedMode === 'Virtual' ? 'bg-[#4f532a] text-white' : 'bg-gray-100 text-gray-400'}`}>💻</div>
                                      <span className={`text-base md:text-lg font-bold text-center ${selectedMode === 'Virtual' ? 'text-[#3a3d1e]' : 'text-gray-600'}`}>Asistencia Virtual</span>
                                      <span className="text-[10px] md:text-xs text-gray-500 mt-1 text-center leading-tight">Ingreso a la plataforma con video y voto en tiempo real.</span>
                                  </label>

                                  <label className={`relative flex flex-col items-center p-4 md:p-6 border-2 rounded-xl cursor-pointer transition-all duration-300 hover:shadow-lg ${selectedMode === 'Presencial' ? 'border-orange-500 bg-orange-50 shadow-md transform scale-[1.02]' : 'border-gray-200 bg-white hover:border-orange-300'}`}>
                                      <input type="radio" name="modo_asistencia" value="Presencial" className="sr-only" required onChange={() => setSelectedMode('Presencial')} />
                                      <div className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center mb-2 md:mb-3 text-xl md:text-2xl ${selectedMode === 'Presencial' ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-400'}`}>📍</div>
                                      <span className={`text-base md:text-lg font-bold text-center ${selectedMode === 'Presencial' ? 'text-orange-900' : 'text-gray-600'}`}>Asistencia Presencial</span>
                                      <span className="text-[10px] md:text-xs text-gray-500 mt-1 text-center leading-tight">Participación física en el auditorio.</span>
                                  </label>
                              </div>
                          </div>

                          {/* SECCION 4 */}
                          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                              <div className="mb-6">
                                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2 ml-1">
                                      Carta de Poder / Soportes (PDF)
                                  </label>
                                  <div className="flex items-center justify-center w-full">
                                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-[#f7f8f0] hover:border-[#4f532a] transition-all">
                                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                              <svg className="w-8 h-8 mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                                              <p className="text-xs text-gray-500"><span className="font-semibold">Clic para subir archivos</span> (PDF)</p>
                                          </div>
                                          <input type="file" name="poderes" accept="application/pdf" multiple className="hidden" onChange={handleFileChange} />
                                      </label>
                                  </div>
                                  
                                  {selectedFiles.length > 0 && (
                                      <div className="mt-3 grid grid-cols-1 gap-2 animate-fade-in">
                                          <p className="text-xs font-bold text-[#4f532a] mb-1">Archivos seleccionados ({selectedFiles.length}):</p>
                                          {selectedFiles.map((file, index) => (
                                              <div key={index} className="flex items-center gap-2 bg-[#f0f2e4] p-2 rounded text-xs text-gray-700 border border-[#dce0c5]">
                                                  <span className="text-lg">📄</span>
                                                  <span className="truncate font-medium">{file.name}</span>
                                                  <span className="text-gray-400 text-[10px] ml-auto">{(file.size / 1024).toFixed(1)} KB</span>
                                              </div>
                                          ))}
                                      </div>
                                  )}
                                  
                                  <p className="text-[10px] text-gray-400 mt-2 ml-1">
                                      * Si no es el representante legal, adjunte carta de poder firmada.
                                  </p>
                              </div>

                              <div>
                                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2 ml-1">Restricciones de Alimentación</label>
                                  <textarea name="restricciones" rows="2" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#4f532a] outline-none" placeholder="Ej: Vegetariano, Alergia al gluten..."></textarea>
                              </div>
                          </div>

                          <div className="pt-6 border-t border-gray-200">
                              <button type="submit" disabled={formSubmitting} className="w-full bg-[#4f532a] text-white px-8 py-4 rounded-xl font-bold hover:bg-[#3a3d1e] transition-all flex items-center justify-center gap-3 text-lg">
                                  {formSubmitting ? 'Procesando...' : 'CONFIRMAR ASISTENCIA E INGRESAR'}
                              </button>
                              <div className="mt-6 text-center">
                                  <button type="button" onClick={handleLogout} className="text-slate-400 text-xs hover:text-red-500 transition-colors font-medium">Cancelar y Cerrar Sesión</button>
                              </div>
                          </div>
                      </form>
                  </div>
              </div>
              {!isAdmin && TawkToChat} 
          </body>
        </html>
      );
  }

  const isActive = (path) => pathname === path ? "bg-[#2f3542] text-white border-l-4 border-blue-500" : "text-gray-400 hover:bg-[#2f3542] hover:text-white";

  return (
    <html lang="es" suppressHydrationWarning>
      <body suppressHydrationWarning className="bg-gray-50 font-sans h-screen overflow-hidden flex flex-col md:flex-row">
        
        {/* --- HEADER MÓVIL CON BOTÓN DE CERRAR SESIÓN --- */}
        <div className="md:hidden h-16 bg-[#181b21] flex items-center justify-between px-4 text-white z-50 fixed w-full top-0 left-0 shadow-md">
            <div className="flex items-center gap-3">
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
                <h1 className="font-bold text-lg">Asamblea Acotur</h1>
            </div>
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-sm">
                   {(usuario?.nombre || usuario?.nombre_empresa || '?').charAt(0)}
                </div>
                {/* BOTON CERRAR SESION MOVIL */}
                <button onClick={handleLogout} className="bg-red-600 p-1.5 rounded-full text-white hover:bg-red-700 transition">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                </button>
            </div>
        </div>

        {/* --- SIDEBAR --- */}
        <aside 
            className={`
                bg-[#1e2129] text-gray-300 flex flex-col shadow-xl transition-all duration-300 ease-in-out z-40
                ${isMobile ? 'fixed inset-y-0 left-0 w-64 mt-16' : (isSidebarOpen ? 'w-64' : 'w-0 overflow-hidden')}
                ${isMobile && !isSidebarOpen ? '-translate-x-full' : 'translate-x-0'}
            `}
        >
          {/* Header Sidebar Desktop */}
          <div className="h-16 hidden md:flex items-center px-4 bg-[#181b21] border-b border-gray-700 justify-between">
            <h1 className={`text-white font-bold text-lg tracking-wide transition-opacity duration-200 ${!isSidebarOpen && 'opacity-0'}`}>
                Asamblea Acotur
            </h1>
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-gray-400 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>
          </div>
          
          <nav className="flex-1 py-6 px-3 space-y-2 overflow-y-auto">
            <Link href="/" className={`flex items-center px-4 py-3 rounded-md transition-colors whitespace-nowrap ${isActive('/')}`}>
              <span className="mr-3 text-xl">🏛️</span> 
              <span className="font-medium">Sala Principal</span>
            </Link>
            <Link href="/orden-dia" className={`flex items-center px-4 py-3 rounded-md transition-colors whitespace-nowrap ${isActive('/orden-dia')}`}>
              <span className="mr-3 text-xl">📅</span> 
              <span className="font-medium">Orden del Día</span>
            </Link>
            {isAdmin && (
              <div className="pt-6 mt-4 border-t border-gray-700">
                <p className="px-4 text-xs font-bold text-gray-500 uppercase mb-2 whitespace-nowrap">Administrador</p>
                <Link href="/usuarios" className={`flex items-center px-4 py-3 rounded-md transition-colors whitespace-nowrap ${isActive('/usuarios')}`}>
                  <span className="mr-3 text-xl">⚙️</span> 
                  <span className="font-medium">Gestión Usuarios</span>
                </Link>
                <Link href="/historial" className={`flex items-center px-4 py-3 rounded-md transition-colors whitespace-nowrap ${isActive('/historial')}`}>
                  <span className="mr-3 text-xl">📊</span> 
                  <span className="font-medium">Historial Votos</span>
                </Link>
                <Link href="/reporte-planchas" className={`flex items-center px-4 py-3 rounded-md transition-colors whitespace-nowrap ${isActive('/reporte-planchas')}`}>
                  <span className="mr-3 text-xl">📈</span> 
                  <span className="font-medium">Reporte Planchas</span>
                </Link>
                <Link href="/documentos" className={`flex items-center px-4 py-3 rounded-md transition-colors whitespace-nowrap ${isActive('/documentos')}`}>
                  <span className="mr-3 text-xl">📂</span> 
                  <span className="font-medium">Gestión Archivos</span>
                </Link>
              </div>
            )}
          </nav>

          <div className="p-4 bg-[#181b21] border-t border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 min-w-[2.5rem] rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                  {(usuario?.nombre || usuario?.nombre_empresa || '?').charAt(0)}
                </div>
                <div className={`overflow-hidden transition-all duration-300 ${!isSidebarOpen && !isMobile ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>
                  <p className="text-sm font-semibold text-white truncate w-32">
                    {usuario?.nombre || usuario?.nombre_empresa || 'Usuario'}
                  </p>
                  <p className="text-xs text-green-400 flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-500 rounded-full inline-block"></span> 
                    En línea <span className="text-gray-400 ml-1 font-mono">({timeActive})</span>
                  </p>
                </div>
              </div>
          </div>
        </aside>

        {/* --- OVERLAY MOBILE --- */}
        {isMobile && isSidebarOpen && (
            <div 
                className="fixed inset-0 bg-black bg-opacity-50 z-30"
                style={{ top: '64px' }} 
                onClick={() => setIsSidebarOpen(false)}
            ></div>
        )}

        <div className="flex-1 flex flex-col min-w-0 h-full relative">
          
          {/* Header Desktop */}
          <header className="hidden md:flex h-16 bg-white shadow-sm items-center justify-between px-4 md:px-8 border-b border-gray-200">
            <div className="flex items-center gap-4">
                {!isSidebarOpen && (
                    <button onClick={() => setIsSidebarOpen(true)} className="text-gray-600 hover:text-blue-900">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                )}
                <h2 className="text-lg md:text-xl font-bold text-blue-900 truncate">
                  {pathname === '/' && '🏛️ Sala Virtual'}
                  {pathname === '/orden-dia' && '📅 Orden del Día'} 
                  {pathname === '/usuarios' && '👥 Gestión de Usuarios'}
                  {pathname === '/historial' && '📜 Historial de Votaciones'}
                  {pathname === '/documentos' && '📂 Archivos del Sistema'}
                  {pathname === '/reporte-planchas' && '📈 Reporte Electoral (Planchas)'}
                </h2>
            </div>
            
            <button onClick={handleLogout} className="text-red-600 border border-red-200 px-3 py-1 md:px-4 md:py-1 rounded hover:bg-red-50 text-xs md:text-sm font-medium transition whitespace-nowrap">
              Cerrar Sesión
            </button>
          </header>
          
          <main className="flex-1 overflow-auto bg-gray-100 p-4 md:p-6 pt-20 md:pt-6">
            {children}
          </main>
        </div>
        
        {/* --- Chat Tawk.to Oculto para Admins --- */}
        {!isAdmin && TawkToChat} 
      </body>
    </html>
  );
}