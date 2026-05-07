import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../api/supabaseClient';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

export default function Mapa() {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersLayer = useRef(null);

  const [properties, setProperties] = useState([]);

  const demoProperties = [
    {
      id: 'demo-1',
      title: 'Casa Distrito 1',
      type: 'casa',
      operation: 'venta',
      price: 4800000,
      zone: 'Distrito 1',
      lat: 28.6542,
      lng: -106.1035,
      status: 'disponible',
    },
    {
      id: 'demo-2',
      title: 'Departamento Reliz',
      type: 'departamento',
      operation: 'renta',
      price: 28000,
      zone: 'Reliz',
      lat: 28.6171,
      lng: -106.1212,
      status: 'disponible',
    },
  ];

  useEffect(() => {
    fetchProperties();
  }, []);

  async function fetchProperties() {
    const { data } = await supabase.from('properties').select('*');
    setProperties(data?.length ? data : demoProperties);
  }

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    mapInstance.current = L.map(mapRef.current, { zoomControl: true }).setView(
      [28.6353, -106.0889],
      12
    );

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(mapInstance.current);

    markersLayer.current = L.layerGroup().addTo(mapInstance.current);
  }, []);

  useEffect(() => {
    if (!mapInstance.current || !markersLayer.current) return;

    markersLayer.current.clearLayers();

    properties.forEach((property) => {
      if (property.lat == null || property.lng == null) return;

      const marker = L.marker([property.lat, property.lng]).addTo(markersLayer.current);

      const safeTitle = String(property.title ?? 'Propiedad');
      const safeZone = String(property.zone ?? '—');
      const safePrice = Number(property.price || 0).toLocaleString('es-MX');
      const safeOp = String(property.operation ?? '');
      const safeType = String(property.type ?? '');

      marker.bindPopup(`
        <div style="min-width: 220px">
          <div style="font-weight: 700; margin-bottom: 4px">${safeTitle}</div>
          <div style="color: #666; font-size: 12px; margin-bottom: 8px">${safeZone}</div>
          <div style="font-weight: 600">$${safePrice}</div>
          <div style="color: #666; font-size: 12px">${safeType} · ${safeOp}</div>
        </div>
      `);
    });
  }, [properties]);

  return (
    <DashboardLayout>
      <div className="grid grid-cols-12 gap-6 h-[85vh]">
        <div className="col-span-12 xl:col-span-4 bg-[#111827] rounded-2xl border border-gray-800 p-4 overflow-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">Propiedades</h2>
            <button
              type="button"
              onClick={fetchProperties}
              className="text-xs px-3 py-2 rounded-lg bg-white/5 border border-gray-800 hover:border-purple-500/30 hover:bg-white/10 transition"
            >
              Recargar
            </button>
          </div>

          <div className="space-y-4">
            {properties.map((property) => (
              <button
                type="button"
                key={property.id}
                className="w-full text-left bg-[#0B0B0F] border border-gray-800 rounded-xl p-4 hover:border-purple-500/30 transition"
                onClick={() => {
                  if (!mapInstance.current) return;
                  if (property.lat == null || property.lng == null) return;
                  mapInstance.current.setView([property.lat, property.lng], 15, { animate: true });
                }}
              >
                <h3 className="font-semibold">{property.title}</h3>
                <p className="text-sm text-gray-400">{property.zone}</p>
                <p className="text-purple-400 mt-2">
                  ${Number(property.price || 0).toLocaleString('es-MX')}
                </p>
              </button>
            ))}

            {properties.length === 0 && (
              <p className="text-gray-500">No hay propiedades aún</p>
            )}
          </div>
        </div>

        <div className="col-span-12 xl:col-span-8 rounded-2xl overflow-hidden border border-gray-800">
          <div ref={mapRef} className="w-full h-full" />
        </div>
      </div>
    </DashboardLayout>
  );
}
