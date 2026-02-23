'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const BotonReporteFinal = dynamic(() => import('@/components/BotonReporteFinal'), { ssr: false });

export default function SalaVirtual() {
  const [user, setUser] = useState(null);
  
  const [data, setData] = useState({
    quorum: 0,
    base: 100,
    video: '',
    googleForm: '', 
    enlaceAuxiliar: '', 
    youtubeControls: 1, // NUEVO: Estado por defecto de controles
    documents: [],
    activePoll: null, 
    results: { total: 0, opciones: {} },
    projectedPoll: null, 
    projectedResults: { total: 0, opciones: {} }, 
    userPower: 0,
    representadosNombres: [], 
    userInfo: { es_habilitado: 1, modo_asistencia: 'Virtual' },
    asambleaActiva: null 
  });

  const [baseInput, setBaseInput] = useState('');
  const [videoInput, setVideoInput] = useState('');
  const [googleFormInput, setGoogleFormInput] = useState(''); 
  const [enlaceAuxiliarInput, setEnlaceAuxiliarInput] = useState(''); 

  const [pollPregunta, setPollPregunta] = useState('');
  const [pollOpciones, setPollOpciones] = useState('');
  const [pollType, setPollType] = useState('sino'); 
  const [pollCargos, setPollCargos] = useState(''); 

  const [file, setFile] = useState(null);
  const [finalReportData, setFinalReportData] = useState(null);
  const [textoVoto, setTextoVoto] = useState(''); 

  const categoriasTexto = ['✅ Aprobación', '👏 Felicitación', '📝 Comentario', '⚠️ Queja/Reclamo', '🙋 Idea'];
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('');

  useEffect(() => {
    let currentUserId = null; 
    if (typeof window !== 'undefined') {
        const u = JSON.parse(localStorage.getItem('usuario_asamblea'));
        setUser(u);
        currentUserId = u?.id; 
    }

    const fetchData = () => {
      const idToSend = currentUserId || user?.id;
      const url = idToSend ? `/api/asamblea?userId=${idToSend}` : '/api/asamblea';
      
      fetch(url)
        .then(res => res.json())
        .then(resData => {
            setData(prev => {
                if (JSON.stringify(prev) !== JSON.stringify(resData)) {
                    return resData;
                }
                return prev;
            });
        })
        .catch(err => console.error("Error fetching data:", err));
    };

    fetchData();
    const interval = setInterval(fetchData, 2000); 
    return () => clearInterval(interval);
  }, []); 

  const updateBase = async () => {
    if(!baseInput) return;
    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_config', base: baseInput })
    });
    alert('Base de Quórum Actualizada');
    setBaseInput(''); 
  };

  const updateVideo = async () => {
    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_config', video: videoInput })
    });
    alert('Link de transmisión actualizado');
    setVideoInput('');
  };

  const updateGoogleForm = async () => {
    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_config', google_form: googleFormInput })
    });
    alert('Formulario de Google actualizado.');
    setGoogleFormInput('');
  };

  const updateEnlaceAuxiliar = async () => {
    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_config', enlace_auxiliar: enlaceAuxiliarInput })
    });
    alert('Enlace auxiliar (Meet/Zoom) actualizado.');
    setEnlaceAuxiliarInput('');
  };

  const startAssembly = async () => {
      if(!confirm('¿Estás seguro de INICIAR la asamblea? Esto marcará la hora de inicio oficial.')) return;
      const res = await fetch('/api/asamblea', {
          method: 'POST',
          body: JSON.stringify({ action: 'start_assembly' })
      });
      if (res.ok) alert('Asamblea Iniciada Correctamente');
  };

  const endAssembly = async () => {
      if(!confirm('¿FINALIZAR la asamblea? Se cerrará el registro y se generará el informe final.')) return;
      const res = await fetch('/api/asamblea', {
          method: 'POST',
          body: JSON.stringify({ action: 'end_assembly' })
      });
      const json = await res.json();
      if (json.success) {
          setFinalReportData(json); 
          alert('Asamblea Finalizada. Descarga el informe abajo.');
      }
  };

  const uploadFile = async () => {
    if (!file) return alert("Selecciona un archivo primero");
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if(res.ok) {
        alert("Archivo subido correctamente");
        setFile(null);
        document.getElementById('fileInput').value = "";
      } else {
        alert("Error al subir");
      }
    } catch (e) {
      console.error(e);
      alert("Error de red");
    }
  };

  const deleteDocument = async (filename) => {
    if(!confirm('¿Estás seguro de eliminar este archivo definitivamente?')) return;
    try {
      const res = await fetch('/api/files', { 
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename })
      });
      if(res.ok) alert("Archivo eliminado correctamente");
    } catch (e) {
      console.error(e);
    }
  };

  const createPoll = async () => {
    let opciones = [];
    if (pollType === 'sino') {
        opciones = ['Si', 'No'];
    } else if (pollType === 'abierta') {
        opciones = ['__TEXTO_LIBRE__']; 
    } else if (pollType === 'escala') {
        const max = parseInt(pollOpciones) || 5; 
        opciones = Array.from({length: max}, (_, i) => (i + 1).toString());
    } else {
        opciones = pollOpciones.split(',').map(s => s.trim()).filter(s => s !== '');
    }

    if (pollType !== 'abierta' && opciones.length < 2) return alert('Mínimo 2 opciones.');
    if (!pollPregunta) return alert('Escribe una pregunta');
    
    if (pollType === 'planchas' && (!pollCargos || pollCargos < 1)) {
        return alert('Para votación por planchas, debes indicar el número de cargos a proveer.');
    }

    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ 
          action: 'create_poll', 
          pregunta: pollPregunta, 
          opciones,
          type: pollType,
          cargos: pollCargos || 0
      })
    });
    
    setPollPregunta('');
    setPollOpciones('');
    setPollCargos('');
    alert('Votación iniciada correctamente');
  };

  const closePoll = async () => {
    if(!confirm('¿Cerrar votación?')) return;
    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'close_poll' })
    });
    setTextoVoto('');
    setCategoriaSeleccionada('');
  };

  const votar = async (respuesta) => {
    if (!respuesta || respuesta.trim() === '') return alert("Respuesta vacía");

    let votoFinal = respuesta;
    if (data.activePoll.type === 'abierta') {
        if (!categoriaSeleccionada) return alert("Por favor selecciona el tipo de intervención antes de enviar.");
        votoFinal = `[${categoriaSeleccionada}] ${respuesta}`;
    }

    const res = await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ 
        action: 'vote', 
        pollId: data.activePoll.id, 
        userId: user.id, 
        respuesta: votoFinal 
      })
    });
    const json = await res.json();
    if(json.error) alert(json.error);
    else {
        alert('Voto registrado exitosamente');
        setTextoVoto('');
        setCategoriaSeleccionada('');
    }
  };

  const getYouTubeId = (url) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const renderVideoContent = () => {
    const url = data.video;
    const isUser = user && user.rol !== 'Admin' && user.rol !== 'admin';
    const isPresencial = data.userInfo.modo_asistencia === 'Presencial';

    if (isUser && isPresencial) {
         return (
             <div className="absolute inset-0 bg-gray-100 flex flex-col items-center justify-center text-center p-6">
                 <div className="text-6xl mb-4">📍</div>
                 <h3 className="text-2xl font-bold text-gray-800 mb-2">Asistencia Presencial</h3>
                 <p className="text-gray-600 max-w-md text-sm md:text-base">Has registrado tu asistencia como presencial. Por favor presta atención a la pantalla principal del auditorio.</p>
             </div>
         );
    }

    if (!url) {
        return (
            <div className="text-center p-10">
                <div className="mb-4 text-4xl md:text-6xl">🏛️</div>
                <p className="text-white text-base md:text-lg font-medium">Asamblea Virtual</p>
                <p className="text-gray-500 text-xs md:text-sm">Esperando inicio de transmisión...</p>
            </div>
        );
    }

    if (url.includes('youtube.com') || url.includes('youtu.be')) {
        const videoId = getYouTubeId(url);
        // NUEVO: Obtenemos la preferencia de controles del estado y se la pasamos a la URL
        const showControls = data.youtubeControls === undefined || data.youtubeControls === 1 ? 1 : 0;
        
        if (videoId) {
            return (
                <iframe 
                    src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1&modestbranding=1&rel=0&enablejsapi=1&controls=${showControls}`} 
                    className="w-full h-full absolute top-0 left-0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen 
                />
            );
        }
    }

    const isZoom = url.includes('zoom');
    const isMeet = url.includes('meet.google');

    if (isZoom || isMeet) {
        return (
            <div className="absolute inset-0 bg-zinc-900 flex flex-col items-center justify-center text-white p-6 text-center">
                <div className={`w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center mb-4 text-2xl md:text-3xl shadow-lg ${isZoom ? 'bg-blue-500' : 'bg-green-500'}`}>
                    {isZoom ? '📷' : '📞'}
                </div>
                <h3 className="text-lg md:text-xl font-bold mb-2">
                    {isZoom ? 'Reunión vía Zoom' : 'Reunión vía Google Meet'}
                </h3>
                <p className="text-gray-400 text-xs md:text-sm mb-6 max-w-sm">
                    La asamblea se está transmitiendo en vivo mediante una sala segura. Haz clic abajo para ingresar.
                </p>
                <a 
                    href={url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className={`px-6 py-2 md:px-8 md:py-3 rounded-full font-bold shadow-lg transform transition hover:scale-105 flex items-center gap-2 text-sm md:text-base ${isZoom ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'}`}
                >
                    <span>Unirse a la Reunión</span>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                </a>
            </div>
        );
    }
    
    return <iframe src={url} className="w-full h-full absolute top-0 left-0" allowFullScreen />;
  };

  if (!user) return <div className="p-20 text-center text-gray-500 font-medium">Cargando panel de asamblea...</div>;
  const isAdmin = user.rol === 'Admin' || user.rol === 'admin';
  const isEnabled = data.userInfo.es_habilitado === 1;

  const renderPollInputs = () => {
      if (!isEnabled) {
          return (
              <div className="bg-gray-100 p-4 rounded-lg border border-gray-300 text-center">
                   <p className="text-red-500 font-bold">⛔ Votación Deshabilitada</p>
                   <p className="text-xs text-gray-500 mt-1">El administrador ha restringido tu participación en esta votación.</p>
              </div>
          );
      }

      const poll = data.activePoll;
      const isAbierta = poll.type === 'abierta' || (poll.opciones && poll.opciones[0] === '__TEXTO_LIBRE__');

      if (isAbierta) {
          return (
              <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-100 p-3 rounded text-sm text-blue-800 font-medium">
                    1. Selecciona el tipo de intervención: <span className="text-red-500">*</span>
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                      {categoriasTexto.map(cat => (
                          <button 
                              key={cat} 
                              type="button"
                              onClick={() => setCategoriaSeleccionada(cat)}
                              className={`text-xs px-4 py-2 rounded-full transition-all shadow-sm font-bold border-2 
                                ${categoriaSeleccionada === cat 
                                  ? 'bg-blue-600 text-white border-blue-600 scale-105' 
                                  : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'
                                }`}
                          >
                              {cat}
                          </button>
                      ))}
                  </div>

                  <div className="bg-blue-50 border border-blue-100 p-3 rounded text-sm text-blue-800 font-medium">
                    2. Redacta tu texto:
                  </div>

                  <textarea 
                      className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                      rows="4"
                      placeholder="Escribe tu opinión o comentario aquí..."
                      value={textoVoto}
                      onChange={(e) => setTextoVoto(e.target.value)}
                  ></textarea>
                  
                  <button 
                      onClick={() => votar(textoVoto)}
                      className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition shadow flex justify-center gap-2 items-center"
                  >
                      <span>Enviar Respuesta</span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                  </button>
              </div>
          );
      }
      return (
          <div className="grid grid-cols-1 gap-3">
             {poll.opciones.map(op => (
               <button 
                 key={op} 
                 onClick={() => votar(op)}
                 className="py-3 px-4 border border-gray-200 rounded-lg hover:bg-blue-600 hover:text-white hover:border-blue-600 transition font-medium text-gray-600 text-sm shadow-sm flex justify-between items-center group bg-white"
               >
                 <span>{op}</span>
                 <span className="text-gray-300 group-hover:text-white text-xs">Seleccionar 👉</span>
               </button>
             ))}
          </div>
      );
  };

  const VotingSection = (
    <div className="bg-white rounded-lg p-6 shadow-sm border-t-4 border-blue-600 mb-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2 border-b pb-2">
            🗳️ Votación en Curso
            {data.activePoll && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full animate-pulse ml-auto">EN VIVO</span>}
        </h3>
        {data.activePoll ? (
          <div>
              {isEnabled ? (
                  <>
                    <p className="font-medium text-blue-900 mb-5 bg-blue-50 p-4 rounded text-center border border-blue-100 shadow-inner text-lg">
                        {data.activePoll.pregunta}
                    </p>
                    {renderPollInputs()}
                  </>
              ) : (
                  <div className="text-center py-6 bg-gray-50 text-gray-400 italic">
                      Votación en curso (Vista restringida por administrador)
                  </div>
              )}
          </div>
        ) : (
          <div className="text-center py-10 bg-gray-50 rounded border border-dashed border-gray-300">
              <span className="text-4xl opacity-20 block mb-2">🗳️</span>
              <p className="text-gray-400 text-sm">No hay votación activa en este momento.</p>
          </div>
        )}
    </div>
  ); 

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20 p-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
         <h1 className="text-xl md:text-2xl font-bold text-gray-800">Sala de Asamblea</h1>
         {!isAdmin && user && (
             <div className="text-right w-full md:w-auto">
                 <p className="text-sm font-bold text-gray-700 mb-1">{user.nombre || user.nombre_empresa}</p>
                 <div className="flex flex-wrap items-center justify-end gap-2">
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full border border-green-200 shadow-sm">
                        Coef. Total: {data.userPower || parseFloat(user.coeficiente).toFixed(2)}
                    </span>
                    {data.representadosNombres && data.representadosNombres.length > 0 && (
                        <span className="text-[10px] bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full border border-orange-200 font-bold max-w-[200px] truncate shadow-sm" title={data.representadosNombres.join(', ')}>
                            Poder de: {data.representadosNombres.join(', ')}
                        </span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-bold shadow-sm ${data.userInfo.modo_asistencia === 'Presencial' ? 'bg-orange-100 text-orange-800 border-orange-200' : 'bg-purple-100 text-purple-800 border-purple-200'}`}>
                         {data.userInfo.modo_asistencia}
                    </span>
                 </div>
             </div>
         )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-black rounded-xl aspect-video flex items-center justify-center shadow-xl relative overflow-hidden group border border-gray-800">
              {renderVideoContent()}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-blue-800 to-blue-900 text-white rounded-xl p-6 shadow-lg text-center flex flex-col justify-center relative overflow-hidden">
              <h3 className="text-sm font-medium opacity-80 mb-1 relative z-10 uppercase tracking-wider">Quórum Presente</h3>
              <div className="text-4xl md:text-5xl font-bold mb-2 relative z-10 tracking-tight">{data.quorum}%</div>
              <p className="text-xs opacity-60 relative z-10">Calculado sobre base {data.base}</p>
            </div>
            
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 h-48 overflow-hidden flex flex-col">
               <h3 className="font-bold text-gray-700 flex items-center gap-2 mb-3 pb-2 border-b">
                 📂 Documentos
               </h3>
               <div className="overflow-y-auto flex-1 pr-2 custom-scrollbar">
                   {data.documents.length === 0 ? (
                     <div className="h-full flex items-center justify-center">
                        <p className="text-xs text-gray-400 italic">Sin archivos disponibles</p>
                     </div>
                   ) : (
                     <div className="space-y-2">
                       {data.documents.map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between gap-2 p-2 bg-gray-50 rounded transition border border-transparent hover:border-blue-100 group hover:bg-blue-50">
                            <a href={`/uploads/${doc.filename}`} target="_blank" className="flex items-center gap-2 text-sm text-gray-700 hover:text-blue-700 truncate flex-1">
                              <span className="text-lg">📄</span>
                              <span className="truncate font-medium">{doc.nombre}</span>
                            </a>
                            {isAdmin && (
                              <button onClick={(e) => { e.preventDefault(); deleteDocument(doc.filename); }} className="text-gray-400 hover:text-red-600 p-1.5 rounded-full hover:bg-red-100 transition">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                              </button>
                            )}
                          </div>
                       ))}
                     </div>
                   )}
               </div>
            </div>
          </div>
          
           {data.googleForm && data.googleForm.trim() !== '' && (
              <div className="bg-gradient-to-r from-[#4f532a] to-[#777d40] rounded-xl p-6 shadow-lg text-white mb-6 flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-in-up">
                 <div className="text-center md:text-left">
                    <h3 className="text-xl font-bold flex items-center justify-center md:justify-start gap-2">
                       <span className="text-2xl">📝</span> Formulario Importante
                    </h3>
                    <p className="text-[#e2e8c3] text-sm mt-1">Por favor diligencia el formulario oficial requerido para la asamblea.</p>
                 </div>
                 <a 
                    href={data.googleForm} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="bg-white text-[#4f532a] px-8 py-3 rounded-full font-bold shadow-md hover:scale-105 transition-transform whitespace-nowrap flex items-center gap-2"
                 >
                    Ir al Formulario
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                 </a>
              </div>
           )}

           {data.enlaceAuxiliar && data.enlaceAuxiliar.trim() !== '' && (
              <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl p-6 shadow-lg text-white mb-6 flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-in-up">
                 <div className="text-center md:text-left">
                    <h3 className="text-xl font-bold flex items-center justify-center md:justify-start gap-2">
                       <span className="text-2xl">📹</span> Sala de Reunión Auxiliar
                    </h3>
                    <p className="text-blue-100 text-sm mt-1">Enlace alternativo de conexión (Google Meet / Zoom).</p>
                 </div>
                 <a 
                    href={data.enlaceAuxiliar} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="bg-white text-blue-700 px-8 py-3 rounded-full font-bold shadow-md hover:scale-105 transition-transform whitespace-nowrap flex items-center gap-2"
                 >
                    Unirse a la llamada
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                 </a>
              </div>
           )}

           {isAdmin && VotingSection}

           {data.projectedPoll && !(data.projectedPoll.type === 'abierta' && !isAdmin) && (
               <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-xl shadow-md border border-emerald-200 mb-6 relative overflow-hidden animate-fade-in-up">
                   <div className="absolute -right-4 -top-4 opacity-10 text-8xl">🏆</div>
                   <h3 className="font-bold text-emerald-900 mb-4 flex items-center justify-between border-b border-emerald-200 pb-3 relative z-10">
                       <span className="flex items-center gap-2">📢 Resultados Oficiales (Votación Cerrada)</span>
                       <span className="bg-emerald-600 text-white text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wide shadow-sm">Proyectado</span>
                   </h3>
                   <p className="font-bold text-gray-800 text-lg mb-5">{data.projectedPoll.pregunta}</p>

                   {data.projectedPoll.type === 'planchas' && data.projectedResults.planchas_data ? (
                       <div className="overflow-x-auto border border-emerald-200 rounded-lg shadow-inner bg-white relative z-10">
                          <table className="w-full text-xs md:text-sm text-left">
                              <thead className="bg-emerald-100 text-emerald-900 uppercase font-bold">
                                  <tr>
                                      <th className="px-4 py-3 border-b border-emerald-200">Plancha</th>
                                      <th className="px-4 py-3 border-b border-emerald-200 text-center">Votos (Coef)</th>
                                      <th className="px-4 py-3 border-b border-emerald-200 text-center">C. Directos</th>
                                      <th className="px-4 py-3 border-b border-emerald-200 text-center">Residuo</th>
                                      <th className="px-4 py-3 border-b border-emerald-200 text-center bg-emerald-200">Total Cargos</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-emerald-100">
                                  {Object.keys(data.projectedResults.planchas_data).map(op => {
                                      const pData = data.projectedResults.planchas_data[op];
                                      const votos = data.projectedResults.opciones[op] || 0;
                                      return (
                                          <tr key={op} className="hover:bg-emerald-50 transition">
                                              <td className="px-4 py-3 font-bold text-gray-800">{op}</td>
                                              <td className="px-4 py-3 text-center font-mono text-gray-600">{votos.toFixed(2)}</td>
                                              <td className="px-4 py-3 text-center text-gray-600">{pData.directos}</td>
                                              <td className="px-4 py-3 text-center font-mono text-gray-500">{pData.residuo.toFixed(2)}</td>
                                              <td className="px-4 py-3 text-center font-bold text-green-700 bg-green-50 text-base">{pData.total_cargos}</td>
                                          </tr>
                                      );
                                  })}
                              </tbody>
                          </table>
                          <div className="bg-emerald-50 p-2 text-right text-xs font-mono text-emerald-800 border-t border-emerald-200 flex justify-between px-4">
                              <span>Cargos a proveer: <b>{data.projectedPoll.cargos}</b></span>
                              <span>Cociente Electoral: <b>{data.projectedResults.cociente?.toFixed(2)}</b></span>
                          </div>
                       </div>
                   ) : (
                       <div className="space-y-5 relative z-10">
                          {data.projectedPoll.type === 'escala' && !isAdmin ? (
                              <div className="bg-white p-6 rounded-lg border border-dashed border-emerald-200 text-center">
                                  <span className="text-3xl block mb-2">✅</span>
                                  <p className="text-emerald-700 font-bold">Encuesta de satisfacción finalizada</p>
                              </div>
                          ) : data.projectedPoll.type === 'abierta' && !isAdmin ? (
                              <></>
                          ) : (
                              Object.keys(data.projectedResults.opciones).map(op => {
                                 const val = data.projectedResults.opciones[op];
                                 const porc = data.projectedResults.total > 0 ? (val / data.projectedResults.total) * 100 : 0;
                                 return (
                                   <div key={op}>
                                      <div className="flex justify-between text-sm mb-1 text-gray-700 font-bold">
                                         <span>{op}</span>
                                         <span>{porc.toFixed(2)}%</span>
                                      </div>
                                      <div className="h-4 bg-gray-200 rounded-full overflow-hidden shadow-inner">
                                         <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000 ease-out" style={{width: `${porc}%`}}></div>
                                      </div>
                                      <div className="text-xs text-gray-500 text-right mt-1 font-mono">Coef: {val.toFixed(2)}</div>
                                   </div>
                                 )
                              })
                          )}
                       </div>
                   )}
               </div>
           )}

           {!(data.activePoll?.type === 'abierta' && !isAdmin) && (
             <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center justify-between border-b pb-3">
                    <span className="flex items-center gap-2">📊 Resultados en Vivo</span>
                    <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">Total Votos: {data.results.total.toFixed(2)}</span>
                </h3>
                
                {data.results.total > 0 ? (
                   data.activePoll && data.activePoll.type === 'planchas' && data.results.planchas_data ? (
                       <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-inner">
                          <table className="w-full text-xs md:text-sm text-left">
                              <thead className="bg-blue-50 text-blue-900 uppercase font-bold">
                                  <tr>
                                      <th className="px-4 py-3 border-b">Plancha</th>
                                      <th className="px-4 py-3 border-b text-center">Votos (Coef)</th>
                                      <th className="px-4 py-3 border-b text-center">C. Directos</th>
                                      <th className="px-4 py-3 border-b text-center">Residuo</th>
                                      <th className="px-4 py-3 border-b text-center bg-blue-100">Total Cargos</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 bg-white">
                                  {Object.keys(data.results.planchas_data).map(op => {
                                      const pData = data.results.planchas_data[op];
                                      const votos = data.results.opciones[op] || 0;
                                      return (
                                          <tr key={op} className="hover:bg-gray-50 transition">
                                              <td className="px-4 py-3 font-bold text-gray-800">{op}</td>
                                              <td className="px-4 py-3 text-center font-mono text-gray-600">{votos.toFixed(2)}</td>
                                              <td className="px-4 py-3 text-center text-gray-600">{pData.directos}</td>
                                              <td className="px-4 py-3 text-center font-mono text-gray-500">{pData.residuo.toFixed(2)}</td>
                                              <td className="px-4 py-3 text-center font-bold text-green-700 bg-green-50 text-base">{pData.total_cargos}</td>
                                          </tr>
                                      );
                                  })}
                              </tbody>
                          </table>
                          <div className="bg-gray-50 p-2 text-right text-xs font-mono text-gray-500 border-t flex justify-between px-4">
                              <span>Cargos a proveer: <b>{data.activePoll.cargos}</b></span>
                              <span>Cociente Electoral: <b className="text-gray-800">{data.results.cociente?.toFixed(2)}</b></span>
                          </div>
                       </div>
                   ) : (
                       <div className="space-y-5">
                          {data.activePoll?.type === 'escala' && !isAdmin ? (
                              <div className="bg-gray-50 p-6 rounded-lg border border-dashed border-gray-300 text-center">
                                  <span className="text-3xl block mb-2">📝</span>
                                  <p className="text-gray-500 font-bold">Encuesta de satisfacción en curso</p>
                              </div>
                          ) : (
                              Object.keys(data.results.opciones).map(op => {
                                 const val = data.results.opciones[op];
                                 const porc = (val / data.results.total) * 100;
                                 return (
                                   <div key={op}>
                                      <div className="flex justify-between text-sm mb-1 text-gray-700 font-bold">
                                         <span>{op === '__TEXTO_LIBRE__' ? 'Votos Escritos' : op}</span>
                                         <span>{porc.toFixed(2)}%</span>
                                      </div>
                                      <div className="h-4 bg-gray-100 rounded-full overflow-hidden shadow-inner">
                                         <div className="h-full bg-blue-600 rounded-full transition-all duration-1000 ease-out relative" style={{width: `${porc}%`}}>
                                             <div className="absolute top-0 left-0 w-full h-full bg-white opacity-20 animate-pulse"></div>
                                         </div>
                                      </div>
                                      <div className="text-xs text-gray-400 text-right mt-1 font-mono">Coef: {val.toFixed(2)}</div>
                                   </div>
                                 )
                              })
                          )}
                       </div>
                   )
                ) : <p className="text-sm text-gray-400 text-center py-4">Esperando primeros votos...</p>}
             </div>
           )}

        </div>

        <div className="space-y-6">      
          {isAdmin ? (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-lg ring-1 ring-black/5">
              <div className="bg-gray-50 px-5 py-4 border-b border-gray-200 flex justify-between items-center">
                <h3 className="font-bold text-gray-800">⚡ Gestión Admin</h3>
                <span className="text-[10px] bg-gray-800 text-white px-2 py-0.5 rounded font-bold tracking-wide">CONTROL</span>
              </div>
              
              <div className="p-5 space-y-6">
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <h4 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-3">Control de Sesión</h4>
                    
                    {data.asambleaActiva ? (
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-sm text-green-700 bg-green-100 px-3 py-2 rounded">
                                <span className="relative flex h-3 w-3">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                                </span>
                                Asamblea en curso
                            </div>
                            <button onClick={endAssembly} className="w-full bg-red-600 text-white py-2 rounded font-bold hover:bg-red-700 shadow-md transition">
                                Finalizar Asamblea
                            </button>
                        </div>
                    ) : (
                        <button onClick={startAssembly} className="w-full bg-green-600 text-white py-2 rounded font-bold hover:bg-green-700 shadow-md transition">
                            Iniciar Asamblea
                        </button>
                    )}

                    {finalReportData && (
                        <div className="mt-3 animate-fade-in-up">
                            <BotonReporteFinal data={finalReportData.reportData} stats={finalReportData.stats} />
                        </div>
                    )}
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Base Quórum</label>
                  <div className="flex mt-1 gap-2">
                    <input type="number" className="w-full border border-gray-300 rounded px-3 py-2 text-sm" placeholder={data.base} value={baseInput} onChange={e => setBaseInput(e.target.value)} />
                    <button onClick={updateBase} className="bg-gray-800 text-white px-4 rounded font-bold text-sm hover:bg-black transition">Set</button>
                  </div>
                </div>

                {/* GESTIÓN DE ENLACES (YOUTUBE Y MEET/AUXILIAR) */}
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Link Transmisión Principal</label>
                  <div className="flex gap-2 mt-1">
                    <input type="text" className="w-full border border-gray-300 rounded px-3 py-2 text-sm" placeholder="URL Transmisión/Meet/YouTube/Zoom" value={videoInput} onChange={e => setVideoInput(e.target.value)} />
                    <button onClick={updateVideo} className="bg-gray-800 text-white px-4 rounded font-bold text-sm hover:bg-black transition">Set</button>
                  </div> 
                  
                  {/* NUEVO: CHECKBOX DE YOUTUBE */}
                  <div className="mt-2 flex items-center gap-2">
                    <label className="text-[11px] text-gray-600 font-bold flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={data.youtubeControls !== 0} 
                        onChange={async (e) => {
                          const val = e.target.checked ? 1 : 0;
                          await fetch('/api/asamblea', {
                            method: 'POST',
                            body: JSON.stringify({ action: 'update_config', youtube_controls: val })
                          });
                          setData(prev => ({...prev, youtubeControls: val}));
                        }} 
                        className="w-3.5 h-3.5 text-blue-600 rounded focus:ring-blue-500"
                      />
                      Mostrar controles de YouTube (Pausa, Volumen, etc.)
                    </label>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                      <span className="text-lg">📝</span> Link Google Forms
                  </label>
                  <div className="flex gap-2 mt-1">
                    <input type="text" className="w-full border border-gray-300 rounded px-3 py-2 text-sm" placeholder="URL Google Forms" value={googleFormInput} onChange={e => setGoogleFormInput(e.target.value)} />
                    <button onClick={updateGoogleForm} className="bg-gray-800 text-white px-4 rounded font-bold text-sm hover:bg-black transition">Set</button>
                  </div> 
                  <p className="text-[10px] text-gray-400 mt-1">Déjalo vacío para ocultarlo a los usuarios.</p>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                      <span className="text-lg">📹</span> Enlace Auxiliar (Meet)
                  </label>
                  <div className="flex gap-2 mt-1">
                    <input type="text" className="w-full border border-gray-300 rounded px-3 py-2 text-sm" placeholder="URL Meet auxiliar" value={enlaceAuxiliarInput} onChange={e => setEnlaceAuxiliarInput(e.target.value)} />
                    <button onClick={updateEnlaceAuxiliar} className="bg-gray-800 text-white px-4 rounded font-bold text-sm hover:bg-black transition">Set</button>
                  </div> 
                  <p className="text-[10px] text-gray-400 mt-1">Déjalo vacío para ocultar el botón azul.</p>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Subir Documento</label>
                  <div className="flex items-center gap-2 mt-1 border border-dashed border-gray-300 p-2 rounded bg-gray-50">
                    <input id="fileInput" type="file" className="w-full text-xs" onChange={e => setFile(e.target.files[0])} />
                    <button onClick={uploadFile} className="bg-blue-600 text-white p-1.5 rounded shadow">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    </button>
                  </div>
                </div>

                <div className="border-t border-gray-100"></div>

                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase mb-3 block tracking-wider">Crear Votación</label>
                   {data.activePoll ? (
                      <div className="bg-red-50 p-4 rounded-lg border border-red-100 text-center animate-pulse ring-1 ring-red-200">
                          <p className="text-xs text-red-700 font-bold mb-3 uppercase">⛔ Votación en Progreso</p>
                          <button onClick={closePoll} className="w-full bg-red-600 text-white py-2 rounded shadow hover:bg-red-700 font-bold text-sm transition">FINALIZAR AHORA</button>
                      </div>
                   ) : (
                    <div className="space-y-3">
                      <input className="w-full border border-gray-300 rounded px-3 py-2 text-sm" placeholder="Pregunta..." value={pollPregunta} onChange={e => setPollPregunta(e.target.value)} />
                      <select className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-white" value={pollType} onChange={e => setPollType(e.target.value)}>
                        <option value="sino">Tipo: Si / No </option>
                        <option value="unica">Tipo: Selección Única</option>
                        <option value="escala">Tipo: Escala Numérica</option>
                        <option value="abierta">Tipo: Texto Libre</option>
                        <option value="planchas">Tipo: Cociente Electoral (Planchas)</option>
                      </select>
                      
                      {(pollType === 'unica' || pollType === 'planchas') && (
                        <div>
                            <input className="w-full border border-yellow-300 bg-yellow-50 text-gray-900 rounded px-3 py-2 text-sm" placeholder="Opciones sep. por coma (Ej: Plancha A, Plancha B)" value={pollOpciones} onChange={e => setPollOpciones(e.target.value)} />
                        </div>
                      )}
                      {pollType === 'escala' && (
                         <input type="number" className="w-full border border-gray-300 rounded px-3 py-2 text-sm" placeholder="Máximo (Ej: 5)" value={pollOpciones} onChange={e => setPollOpciones(e.target.value)} />
                      )}
                      
                      {pollType === 'planchas' && (
                         <input type="number" className="w-full border border-green-300 bg-green-50 text-gray-900 rounded px-3 py-2 text-sm" placeholder="Número de Cargos a Proveer (Ej: 9)" value={pollCargos} onChange={e => setPollCargos(e.target.value)} />
                      )}

                      <button onClick={createPoll} className="w-full bg-[#4f532a] text-white py-2.5 rounded font-bold text-sm shadow hover:bg-[#6b6f3b] transition flex justify-center items-center gap-2 mt-2">
                        <span>LANZAR VOTACIÓN</span>
                      </button>
                    </div>
                   )}
                </div>
              </div>
            </div>
          ) : (
            <div className="sticky top-6">
                <div className="bg-gradient-to-r from-blue-50 to-white border border-blue-100 p-5 rounded-xl mb-6 shadow-sm">
                    <p className="text-xs uppercase text-gray-400 font-bold tracking-wider mb-1">Bienvenido</p>
                    <p className="text-lg font-bold text-blue-900">{user.nombre}</p>
                    <div className="flex items-center gap-2 mt-2">
                         <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                         <p className="text-xs text-gray-600">Coeficiente: <span className="font-bold">{parseFloat(user.coeficiente).toFixed(2)}</span></p>
                    </div>
                </div>
                {VotingSection}
            </div>
          )}
        </div>
      </div>
    </div> 
  );
}