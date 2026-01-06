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
  const [file, setFile] = useState(null);

  useEffect(() => {
    const u = JSON.parse(localStorage.getItem('usuario_asamblea'));
    setUser(u);

    const fetchData = () => {
      fetch('/api/asamblea')
        .then(res => res.json())
        .then(resData => {
            setData(resData);
            if (resData.base && document.activeElement !== document.getElementById('baseInput')) {
               // setBaseInput(resData.base); 
            }
        });
    };

    fetchData();
    const interval = setInterval(fetchData, 2000); 
    return () => clearInterval(interval);
  }, []);

  // --- FUNCIONES ---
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
    setVideoInput('');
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

  const createPoll = async () => {
    let opciones = [];
    if (pollType === 'sino') opciones = ['Si', 'No', 'Abstención'];
    else opciones = pollOpciones.split(',').map(s => s.trim());

    if (opciones.length < 2) return alert('Mínimo 2 opciones');

    await fetch('/api/asamblea', {
      method: 'POST',
      body: JSON.stringify({ action: 'create_poll', pregunta: pollPregunta, opciones })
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

  // --- COMPONENTE DE VOTACIÓN (Extraído para reutilizar) ---
  const VotingSection = (
    <div className="bg-white rounded-lg p-6 shadow-sm border-t-4 border-blue-500 mb-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            🗳️ Votación en Curso
            {data.activePoll && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full animate-pulse">EN VIVO</span>}
        </h3>
        {data.activePoll ? (
          <div>
             <p className="font-medium text-blue-900 mb-3 bg-blue-50 p-3 rounded text-center border border-blue-100">
                {data.activePoll.pregunta}
             </p>
             <div className="grid grid-cols-1 gap-2">
                {data.activePoll.opciones.map(op => (
                  <button 
                    key={op} 
                    onClick={() => votar(op)}
                    className="py-3 px-4 border border-gray-300 rounded-lg hover:bg-blue-600 hover:text-white hover:border-blue-600 transition font-medium text-gray-700 text-sm shadow-sm"
                  >
                    {op}
                  </button>
                ))}
             </div>
          </div>
        ) : (
          <div className="text-center py-8 bg-gray-50 rounded border border-dashed border-gray-300">
             <p className="text-gray-400 text-sm">No hay votación activa.</p>
          </div>
        )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* COLUMNA IZQUIERDA (Contenido Principal) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* VIDEO PLAYER */}
          <div className="bg-black rounded-xl aspect-video flex items-center justify-center shadow-lg relative overflow-hidden group">
             {data.video ? (
                <iframe src={`https://www.youtube.com/embed/${data.video.includes('v=') ? data.video.split('v=')[1] : data.video}`} className="w-full h-full absolute" allowFullScreen />
             ) : (
                <div className="text-center">
                    <p className="text-white text-lg font-medium">Asamblea Virtual</p>
                    <p className="text-gray-500 text-sm">Esperando transmisión...</p>
                </div>
             )}
          </div>

          {/* TARJETAS INFO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Quórum */}
            <div className="bg-[#1e40af] text-white rounded-lg p-6 shadow-md text-center flex flex-col justify-center relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-10">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24" viewBox="0 0 20 20" fill="currentColor"><path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" /></svg>
              </div>
              <h3 className="text-sm font-medium opacity-90 mb-1 relative z-10">Quórum Presente</h3>
              <div className="text-5xl font-bold mb-2 relative z-10">{data.quorum}%</div>
              <p className="text-xs opacity-75 relative z-10">Coeficiente Conectado</p>
            </div>
            
            {/* Lista Documentos */}
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 h-48 overflow-auto">
               <h3 className="font-bold text-gray-700 flex items-center gap-2 mb-3 sticky top-0 bg-white pb-2 border-b">
                 📂 Documentos
               </h3>
               {data.documents.length === 0 ? (
                 <p className="text-sm text-gray-400 italic text-center py-4">Sin archivos disponibles</p>
               ) : (
                 <div className="space-y-2">
                   {data.documents.map((doc) => (
                     <a 
                       key={doc.id} 
                       href={`/uploads/${doc.filename}`} 
                       target="_blank"
                       className="block text-sm p-2 bg-gray-50 text-blue-600 hover:bg-blue-50 rounded truncate border border-gray-100 transition hover:shadow-sm"
                     >
                       📄 {doc.nombre}
                     </a>
                   ))}
                 </div>
               )}
            </div>
          </div>
          
           {/* LOGICA DE POSICIONAMIENTO: */}
           {/* Si es ADMIN: La votación aparece aquí (Izquierda) */}
           {/* Si es USER: La votación NO aparece aquí (Se mueve a la derecha) */}
           {isAdmin && VotingSection}

           {/* RESULTADOS */}
           <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-700 mb-4 flex items-center justify-between">
                  <span>📊 Resultados en Vivo</span>
                  <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded">Total Coeficiente: {data.results.total.toFixed(4)}</span>
              </h3>
              {data.results.total > 0 ? (
                 <div className="space-y-4">
                    {Object.keys(data.results.opciones).map(op => {
                       const val = data.results.opciones[op];
                       const porc = (val / data.results.total) * 100;
                       return (
                         <div key={op}>
                            <div className="flex justify-between text-sm mb-1 text-gray-700 font-medium">
                               <span>{op}</span>
                               <span>{porc.toFixed(2)}%</span>
                            </div>
                            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                               <div className="h-full bg-blue-500 rounded-full transition-all duration-1000 ease-out" style={{width: `${porc}%`}}></div>
                            </div>
                            <div className="text-xs text-gray-400 text-right mt-1">Coef: {val.toFixed(4)}</div>
                         </div>
                       )
                    })}
                 </div>
              ) : <p className="text-sm text-gray-400 text-center py-4">Esperando primeros votos...</p>}
           </div>
        </div>

        {/* COLUMNA DERECHA */}
        <div className="space-y-6">
          
          {/* Si es ADMIN: Muestra el Panel de Control */}
          {isAdmin ? (
            <div className="bg-white border-2 border-yellow-400 rounded-lg overflow-hidden shadow-sm">
              <div className="bg-yellow-50 px-4 py-3 border-b border-yellow-200 flex justify-between items-center">
                <h3 className="font-bold text-yellow-800">⚡ Panel Admin</h3>
                <span className="text-[10px] bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded-full font-bold">CONTROL</span>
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
                     <div className="bg-red-50 p-3 rounded border border-red-200 text-center animate-pulse">
                        <p className="text-xs text-red-800 font-bold mb-2">¡Votación En Curso!</p>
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
            // Si es USER: Aquí aparece la Votación (Columna Derecha)
            <div className="sticky top-4">
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg mb-4 text-center">
                    <p className="text-sm font-bold text-blue-800">👋 Hola, {user.nombre}</p>
                    <p className="text-xs text-blue-600">Coeficiente: {user.coeficiente}</p>
                </div>
                {VotingSection}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}