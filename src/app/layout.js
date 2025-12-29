'use client';
import "./globals.css";
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function RootLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true); // Evita error de hidratación
    const storedUser = localStorage.getItem('usuario_asamblea');
    if (storedUser) {
      setUsuario(JSON.parse(storedUser));
    } else if (pathname !== '/login') {
      router.push('/login');
    }
  }, [pathname, router]);

  const handleLogout = () => {
    localStorage.removeItem('usuario_asamblea');
    setUsuario(null);
    router.push('/login');
  };

  // Si no ha montado, renderizamos un shell vacío para evitar errores
  if (!mounted) return <html lang="es"><body></body></html>;

  // Si es Login, render limpio
  if (pathname === '/login') {
    return (
      <html lang="es">
        <body className="bg-gray-900 font-sans h-screen flex justify-center items-center">
          {children}
        </body>
      </html>
    );
  }

  // Layout Principal
  return (
    <html lang="es">
      <body className="bg-gray-50 font-sans h-screen overflow-hidden flex">
        {/* SIDEBAR */}
        <aside className="w-64 bg-[#1e2129] text-gray-300 flex flex-col shadow-xl">
          <div className="h-16 flex items-center px-6 bg-[#181b21] border-b border-gray-700">
            <h1 className="text-white font-bold text-lg tracking-wide">Asamblea App</h1>
          </div>
          <nav className="flex-1 py-6 px-3 space-y-2">
            <div className="px-4 py-3 bg-[#2f3542] text-white rounded-md border-l-4 border-blue-500">
              <span className="mr-3">👥</span> <span className="font-medium">Sala Principal</span>
            </div>
          </nav>
          <div className="p-4 bg-[#181b21] border-t border-gray-700">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                  {usuario?.nombre?.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{usuario?.nombre}</p>
                  <p className="text-xs text-green-400">En línea</p>
                </div>
             </div>
          </div>
        </aside>

        {/* CONTENIDO */}
        <div className="flex-1 flex flex-col">
          <header className="h-16 bg-white shadow-sm flex items-center justify-between px-8 border-b border-gray-200">
            <h2 className="text-xl font-bold text-blue-900">🏛️ Sala Virtual</h2>
            <button onClick={handleLogout} className="text-red-600 border border-red-200 px-4 py-1 rounded hover:bg-red-50 text-sm">
              Salir
            </button>
          </header>
          <main className="flex-1 overflow-auto bg-gray-100 p-6">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}