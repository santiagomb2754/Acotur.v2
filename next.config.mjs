/** @type {import('next').NextConfig} */
const nextConfig = {
  // Esto evita que el servidor intente procesar la librería PDF durante el build
  serverExternalPackages: ['@react-pdf/renderer'],
  
  webpack: (config) => {
    // Esto evita el error de "canvas" que suele romper Linux
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;