import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { LAGUNA_CENTER } from '../constants/catalogo.js';

// Corrección de iconos por defecto de Leaflet en Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export default function MapaConsultorio({
  lat,
  lng,
  nombre,
  direccion,
  interactive = false,
  onSelect,
  height = 320,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const parsedLat = Number.isFinite(Number(lat)) ? Number(lat) : LAGUNA_CENTER.lat;
  const parsedLng = Number.isFinite(Number(lng)) ? Number(lng) : LAGUNA_CENTER.lng;

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [parsedLat, parsedLng],
      zoom: 14,
      scrollWheelZoom: interactive,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([parsedLat, parsedLng], {
      draggable: interactive,
    }).addTo(map);

    if (interactive) {
      map.on('click', (e) => {
        const nextLat = Number(e.latlng.lat.toFixed(6));
        const nextLng = Number(e.latlng.lng.toFixed(6));
        marker.setLatLng([nextLat, nextLng]);
        onSelectRef.current?.({ lat: nextLat, lng: nextLng });
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const nextLat = Number(pos.lat.toFixed(6));
        const nextLng = Number(pos.lng.toFixed(6));
        onSelectRef.current?.({ lat: nextLat, lng: nextLng });
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Inicializar una sola vez por modo interactivo; las coordenadas se sincronizan abajo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive]);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([parsedLat, parsedLng]);
    mapRef.current.setView([parsedLat, parsedLng], mapRef.current.getZoom());

    if (!interactive && (nombre || direccion)) {
      const popupLines = [
        nombre ? `<strong>${nombre}</strong>` : '',
        direccion ? `<br/><span>${direccion}</span>` : '',
      ].filter(Boolean);
      markerRef.current.bindPopup(popupLines.join('')).openPopup();
    }
  }, [parsedLat, parsedLng, nombre, direccion, interactive]);

  return (
    <div>
      <div
        ref={containerRef}
        className="map-wrapper"
        style={{ height }}
        aria-label={
          interactive
            ? 'Mapa interactivo para seleccionar la ubicación del consultorio'
            : `Mapa de ubicación de ${nombre || 'consultorio'}`
        }
      />
      {interactive && (
        <p className="map-hint">
          Haz clic en el mapa o arrastra el marcador para ajustar las coordenadas exactas.
        </p>
      )}
    </div>
  );
}
