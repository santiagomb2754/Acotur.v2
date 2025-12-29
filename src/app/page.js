'use client'; 
import { useEffect, useState } from 'react';

export default function SalaVirtual() {
  const [user, setUser] = useState(null);
  
  // Data del Servidor
  const [data, setData] = useState({
    quorum: 0,
    base: 100,
    video: '',
    documents: [],
    activePoll: null,
    results: { total: 0, opciones: {} }
  });

  // Estados Locales (Inputs)
  const [baseInput, setBaseInput] = useState('');
  const [videoInput, setVideoInput] = useState('');
  const [pollPregunta, setPollPregunta] = useState('');
  const [pollOpciones, setPollOpciones] = useState('');
  const [pollType, setPollType] = useState('sino');
  const [file, setFile] = useState(null); // Archivo a subir

  useEffect(() => {
    const u = JSON.parse(localStorage.getItem('usuario_asamblea'));
    setUser(u);

    const fetchData = () => {
      fetch('/api/asamblea')
        .then(res => res.json())
        .then(resData => {
            setData(resData);
            // Sincronizamos el input de base solo si el usuario no está escribiendo
            if (resData.base && document.activeElement !== document.getElementById('baseInput')) {
               // setBaseInput(resData.base); // Opcional: Descomentar si quieres que se sobrescriba siempre
            }
        });
    };

    fetchData();
    const interval = setInterval(fetchData, 2000); 
    return () => clearInterval(interval);
  }, []);

  // --- FUNCIONES ADMIN ---
  
  // 1. Actualizar Base del Quorum
  const updateBase = async () => {
    if(!baseInput) return;
    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_config', base: baseInput })
    });
    alert('Base de Quórum Actualizada');
    setBaseInput(''); // Limpiamos para ver el nuevo valor venir del server
  };

  // 2. Actualizar Video
  const updateVideo = async () => {
    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_config', video: videoInput })
    });
    setVideoInput('');
  };

  // 3. Subir Archivo
  const uploadFile = async () => {
    if (!file) return alert("Selecciona un archivo primero");
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      if(res.ok) {
        alert("Archivo subido correctamente");
        setFile(null);
        // Reset del input file
        document.getElementById('fileInput').value = "";
      } else {
        alert("Error al subir");
      }
    } catch (e) {
      console.error(e);
      alert("Error de red");
    }
  };

  // 4. Votaciones
  const createPoll = async () => {
    let opciones = [];
    if (pollType === 'sino') opciones = ['Si', 'No', 'Abstención'];
    else opciones = pollOpciones.split(',').map(s => s.trim());

    if (opciones.length < 2) return alert('Mínimo 2 opciones');

    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ 
        action: 'create_poll', 
        pregunta: pollPregunta, 
        opciones 
      })
    });
    setPollPregunta('');
    alert('Votación iniciada');
  };

  const closePoll = async () => {
    if(!confirm('¿Cerrar votación?')) return;
    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'close_poll' })
    });
  };

  const votar = async (respuesta) => {
    const res = await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ 
        action: 'vote', 
        pollId: data.activePoll.id, 
        userId: user.id, 
        respuesta 
      })
    });
    const json = await res.json();
    if(json.error) alert(json.error);
    else alert('Voto registrado');
  };

  if (!user) return <div className="p-10 text-center">Cargando...</div>;
  const isAdmin = user.rol === 'Admin' || user.rol === 'admin';

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* COLUMNA IZQUIERDA (Usuario) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* VIDEO PLAYER */}
          <div className="bg-black rounded-xl aspect-video flex items-center justify-center shadow-lg relative overflow-hidden group">
             {data.video ? (
                <iframe src={`https://www.youtube.com/embed/${data.video.includes('v=') ? data.video.split('v=')[1] : data.video}`} className="w-full h-full absolute" allowFullScreen />
             ) : (
                <p className="text-gray-500">Esperando transmisión...</p>
             )}
          </div>

          {/* TARJETAS INFO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Quórum */}
            <div className="bg-[#1e40af] text-white rounded-lg p-6 shadow-md text-center flex flex-col justify-center">
              <h3 className="text-sm font-medium opacity-90 mb-1">Quórum Presente</h3>
              <div className="text-5xl font-bold mb-2">{data.quorum}%</div>
              <p className="text-xs opacity-75">Calculado sobre base: {data.base}</p>
            </div>
            
            {/* Lista Documentos */}
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 h-48 overflow-auto">
               <h3 className="font-bold text-gray-700 flex items-center gap-2 mb-3 sticky top-0 bg-white pb-2 border-b">
                 📂 Documentos
               </h3>
               {data.documents.length === 0 ? (
                 <p className="text-sm text-gray-400 italic text-center py-4">Sin archivos</p>
               ) : (
                 <div className="space-y-2">
                   {data.documents.map((doc) => (
                     <a 
                        key={doc.id} 
                        href={`/uploads/${doc.filename}`} 
                        target="_blank"
                        className="block text-sm p-2 bg-gray-50 text-blue-600 hover:bg-blue-50 rounded truncate border border-gray-100"
                     >
                       📄 {doc.nombre}
                     </a>
                   ))}
                 </div>
               )}
            </div>
          </div>
          
           {/* VOTACIÓN ACTIVA */}
           <div className="bg-white rounded-lg p-6 shadow-sm border-t-4 border-blue-500">
               <h3 className="font-bold text-gray-800 mb-4">🗳️ Votación en Curso</h3>
               {data.activePoll ? (
                 <div>
                    <p className="font-medium text-blue-900 mb-3 bg-blue-50 p-2 rounded text-center">{data.activePoll.pregunta}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                       {data.activePoll.opciones.map(op => (
                         <button 
                           key={op} 
                           onClick={() => votar(op)}
                           className="py-2 px-4 border border-gray-300 rounded hover:bg-blue-600 hover:text-white transition font-medium text-gray-700 text-sm"
                         >
                           {op}
                         </button>
                       ))}
                    </div>
                 </div>
               ) : (
                 <p className="text-gray-400 text-center text-sm py-4">No hay votación activa en este momento.</p>
               )}
            </div>

           {/* RESULTADOS */}
           <div className="bg-white p-6 rounded-lg shadow-sm">
              <h3 className="font-bold text-gray-700 mb-4">📊 Resultados en Vivo</h3>
              {data.results.total > 0 ? (
                 <div className="space-y-3">
                    {Object.keys(data.results.opciones).map(op => {
                       const val = data.results.opciones[op];
                       const porc = (val / data.results.total) * 100;
                       return (
                         <div key={op}>
                            <div className="flex justify-between text-xs mb-1 text-gray-600">
                               <span>{op}</span>
                               <span>{val.toFixed(2)} ({porc.toFixed(1)}%)</span>
                            </div>
                            <div className="h-2 bg-gray-200 rounded-full">
                               <div className="h-2 bg-green-500 rounded-full transition-all duration-500" style={{width: `${porc}%`}}></div>
                            </div>
                         </div>
                       )
                    })}
                 </div>
              ) : <p className="text-xs text-gray-400 text-center">Sin datos...</p>}
           </div>
        </div>

        {/* COLUMNA DERECHA (Panel Admin) */}
        <div className="space-y-6">
          {isAdmin ? (
            <div className="bg-white border-2 border-yellow-400 rounded-lg overflow-hidden shadow-sm">
              <div className="bg-yellow-50 px-4 py-3 border-b border-yellow-200">
                <h3 className="font-bold text-yellow-800">⚡ Panel Admin</h3>
              </div>
              
              <div className="p-4 space-y-5">
                
                {/* 1. QUORUM BASE */}
                <div>
                  <label className="text-xs font-bold text-gray-600 uppercase">Definir Total Quórum (Base)</label>
                  <div className="flex mt-1 gap-2">
                    <input 
                      id="baseInput"
                      type="number" 
                      className="w-full border border-gray-300 bg-white text-gray-900 rounded px-3 py-2 text-sm" 
                      placeholder={data.base}
                      value={baseInput}
                      onChange={e => setBaseInput(e.target.value)}
                    />
                    <button onClick={updateBase} className="bg-[#b7791f] text-white px-3 rounded font-bold text-sm hover:bg-[#966014]">Set</button>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">Base actual: {data.base}</p>
                </div>

                {/* 2. VIDEO URL */}
                <div>
                  <label className="text-xs font-bold text-gray-600 uppercase">Link YouTube</label>
                  <div className="flex mt-1 gap-2">
                    <input 
                      type="text" 
                      className="w-full border border-gray-300 bg-white text-gray-900 rounded px-3 py-2 text-sm" 
                      placeholder="URL..."
                      value={videoInput}
                      onChange={e => setVideoInput(e.target.value)}
                    />
                    <button onClick={updateVideo} className="bg-[#b7791f] text-white px-3 rounded font-bold text-sm hover:bg-[#966014]">Set</button>
                  </div>
                </div>

                {/* 3. SUBIR ARCHIVO */}
                <div>
                  <label className="text-xs font-bold text-gray-600 uppercase">Subir Documento</label>
                  <div className="flex items-center gap-2 mt-1 border border-gray-300 p-1 rounded bg-gray-50">
                    <input 
                      id="fileInput"
                      type="file" 
                      className="w-full text-xs text-gray-700"
                      onChange={e => setFile(e.target.files[0])}
                    />
                    <button onClick={uploadFile} className="bg-green-600 text-white px-2 py-1 text-xs rounded font-bold">Subir</button>
                  </div>
                </div>

                <hr className="border-gray-200" />

                {/* 4. GESTIÓN VOTACIÓN */}
                <div>
                  <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">Gestión de Votación</label>
                  
                  {data.activePoll ? (
                     <div className="bg-red-50 p-3 rounded border border-red-200 text-center">
                        <p className="text-xs text-red-800 font-bold mb-2">¡Votación activa!</p>
                        <button onClick={closePoll} className="w-full bg-red-600 text-white py-2 rounded font-bold text-sm shadow hover:bg-red-700">
                           TERMINAR VOTACIÓN
                        </button>
                     </div>
                  ) : (
                    <div className="space-y-2">
                      <input 
                        className="w-full border border-gray-300 bg-white text-gray-900 rounded px-3 py-2 text-sm" 
                        placeholder="Escribe la pregunta..." 
                        value={pollPregunta}
                        onChange={e => setPollPregunta(e.target.value)}
                      />
                      <select 
                        className="w-full border border-gray-300 bg-white text-gray-900 rounded px-3 py-2 text-sm"
                        value={pollType}
                        onChange={e => setPollType(e.target.value)}
                      >
                        <option value="sino">Opción: Si / No / Abstención</option>
                        <option value="custom">Opción: Personalizada</option>
                      </select>
                      
                      {pollType === 'custom' && (
                        <input 
                          className="w-full border border-yellow-200 bg-yellow-50 text-gray-900 rounded px-3 py-2 text-sm" 
                          placeholder="Opciones: Rojo, Azul, Verde" 
                          value={pollOpciones}
                          onChange={e => setPollOpciones(e.target.value)}
                        />
                      )}

                      <button onClick={createPoll} className="w-full bg-blue-600 text-white py-2 rounded font-bold text-sm shadow hover:bg-blue-700 mt-2">
                        INICIAR VOTACIÓN
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-gray-200 rounded text-center text-sm text-gray-600 border border-gray-300">
               <p>👋 Bienvenido, Asambleísta.</p>
               <p className="text-xs mt-1">Espera las instrucciones del administrador.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}