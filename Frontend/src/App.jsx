import { Routes, Route } from 'react-router-dom';
// import { useEffect, useState } from "react";
import Header from './components/Header.jsx';
// import NegocioCard from "./components/NegocioCard.jsx";
import Inicio from './pages/Inicio.jsx';
import NegociosLista from './pages/NegociosLista.jsx';
import NegocioDetalle from './pages/NegocioDetalle.jsx';
import NegocioNuevo from './pages/NegocioNuevo.jsx';
import NoEncontrada from './pages/NoEncontrada.jsx';

// const API = 'http://localhost:3000/api';

export default function App()
{
//   const [negocios, setNegocios] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [municipio, setMunicipio] = useState(''); // '' = todos

// useEffect(() => {
//   let cancel = false;

//   async function cargar() {
//     try {
//       setLoading(true);
//       setError(null);

//       const url = municipio
//         ? `${API}/negocios?municipio=${encodeURIComponent(municipio)}`
//         : `${API}/negocios`;

//         const res = await fetch(url);
//         if (!res.ok) throw new Error('No se pudo cargar la lista');

//         const json = await res.json();
//         const lista = json.data ?? json;

//         if (!cancel) setNegocios(Array.isArray(lista) ? lista : []);
//     } catch (e) {
//       if (!cancel) {
//         setError(e.message || 'Error de red');
//         setNegocios([]);
//       }
//     } finally {
//       if (!cancel) setLoading(false);
//     }
  // }

//   cargar();
//   return () => { cancel = true; };
// }, [municipio]);

  // const [negocios] = useState([
  //   {
  //     id: '1',
  //     nombre: 'Cafe Laguna',
  //     giro: 'Cafetería',
  //     municipio: 'Torreón',
  //     telefono: '8711111111',
  //   },
  //   {
  //     id: '2',
  //     nombre: 'Tacos El Güero',
  //     giro: 'Alimentos',
  //     municipio: 'Torreón',
  //     telefono: '8712222222',
  //   },
  //   {
  //     id: '3',
  //     nombre: 'Ferretería del Nazas',
  //     giro: 'Ferretería',
  //     municipio: 'Gómez Palacio',
  //     telefono: '8713333333',
  //   },
  //   {
  //     id: '4',
  //     nombre: 'Panadería San Isidro',
  //     giro: 'Alimentos',
  //     municipio: 'Lerdo',
  //     telefono: '8714444444',
  //   },
  // ]);

  return (
    <div style={{  maxWidth: 640, margin: '0 auto', padding: 16  }}>
      <Header />
      <Routes>
        <Route path='/' element={<Inicio />} />
        <Route path='/negocios' element={<NegociosLista />} />
        <Route path='/negocios/nuevo' element={<NegocioNuevo />} />
        <Route path='/negocios/:id' element={<NegocioDetalle />} />
        <Route path='*' element={<NoEncontrada />} />
      </Routes>
    </div>
  //   <main style={{ maxWidth: 640, margin: '0 auto', padding: 16 }}>
  //     <Header />

  //     <label style={{ maxWidth: 640, margin: '0 auto', padding: 16 }}>
  //       Filtrar por municipio:{' '}
  //       <select
  //           value={municipio}
  //           onChange={(e) => setMunicipio(e.target.value)}
  //       >
  //         <option value="">Todos</option>
  //         <option value="Torreón">Torreón</option>
  //         <option value="Gómez Palacio">Gómez Palacio</option>
  //         <option value="Lerdo">Lerdo</option>
  //         <option value="Matamoros">Matamoros</option>
  //       </select>
  //     </label>

  //     {loading && <p>Cargando negocios...</p>}

  //     {error && (
  //       <p style={{ color: '#b91c1c' }}>
  //         Error: {error}. ¿Está el backend en el puerto 3000?
  //       </p>
  //     )}

  //     {!loading && !error && negocios.length === 0 && (
  //       <p>No hay negocios para mostrar.</p>
  //     )}

  //     {!loading && !error && negocios.map((n) => (
  //       <NegocioCard key={n._id || n.id} negocio={n} />
  //     ))}
  //   </main>
   );
}

/**
 * ¿Para qué sirve useEffect?
 * React renderiza la UI. Algunas cosas no son "dibujar": pedir datos a un servidor,
 * suscribirse a algo, sincronizar con el exterior. Eso son Efectos.
 * 
 * Al montar el componente (o al cambiar el filtro), pide la lista a la API.
 * 
 * useEffect(() => {
 *    // código del efecto (fetch, etc) 
 *    return () => {
 *      // limpieza opcional (cancelar / ignorar respuesta tarde)
 *    };
 * }, [/* dependencias *\/]);
 * 
 * [] (vacío)   Una vez, al montar el componente
 * [municipio]  Al montar y cada vez que municipio cambie
 * Sin array    Después de cada render -> casi siempre es un error
 * 
 */