<script setup lang="ts">
import { Map as MapLibre, Marker, NavigationControl, AttributionControl, setWorkerUrl, type GeoJSONSource, type CanvasSource } from 'maplibre-gl'
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { t } from './i18n'
import { mascara, posaLloc, rutes, triada, triant, viatge, xarxa } from './estat'

setWorkerUrl(urlWorker)
const el = ref<HTMLElement>(), llenc = document.createElement('canvas')
const mapa = shallowRef<MapLibre>(), a3d = ref(false), llest = ref(false)
const pins: Record<string, Marker> = {}
const buit = { type: 'FeatureCollection' as const, features: [] }
const linia = (coords: [number, number][]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: coords } })

function pintaOmbra() {
  const m = mascara.value, x = xarxa.value
  if (!m || !x) return
  const { w, h } = x.graf
  if (llenc.width !== w) { llenc.width = w; llenc.height = h }
  const im = new ImageData(w, h), px = new Uint32Array(im.data.buffer)
  for (let i = 0; i < m.length; i++) px[i] = m[i] ? 0xff334d0b : 0x00334d0b // ABGR
  llenc.getContext('2d')!.putImageData(im, 0, 0)
  const s = mapa.value?.getSource('ombra') as CanvasSource | undefined
  if (s) { s.play(); mapa.value!.once('render', () => s.pause()); mapa.value!.triggerRepaint() }
}
function pintaRutes() {
  if (!llest.value) return
  const r = rutes.value, m = mapa.value!
  ;(m.getSource('curta') as GeoJSONSource).setData(r ? linia(r.curta.coords) : buit)
  ;(m.getSource('fresca') as GeoJSONSource).setData(r && !r.iguals ? linia(r.fresca.coords) : buit)
  const fresca = triada.value === 'fresca' && !!r && !r.iguals
  m.setPaintProperty('curta', 'line-opacity', fresca ? 0.75 : 1); m.setPaintProperty('curta', 'line-width', fresca ? 4 : 6)
  m.setPaintProperty('fresca', 'line-opacity', fresca ? 1 : 0.6); m.setPaintProperty('fresca', 'line-width', fresca ? 7 : 4)
  pins.origen.setLngLat(viatge.puntOrigen); pins.desti.setLngLat(viatge.puntDesti)
}
function enquadra() {
  const r = rutes.value
  if (!r || !llest.value) return
  const c = [...r.curta.coords, ...r.fresca.coords], xs = c.map((p) => p[0]), ys = c.map((p) => p[1])
  mapa.value!.fitBounds([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], { padding: 50, bearing: -45, pitch: a3d.value ? 50 : 0, maxZoom: 17,
    duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600 })
}
function canvia3d() {
  a3d.value = !a3d.value
  mapa.value!.setLayoutProperty('edificis3d', 'visibility', a3d.value ? 'visible' : 'none')
  enquadra()
}
function pin(classe: string, lletra: string) {
  const d = document.createElement('div'); d.className = 'pin ' + classe; d.textContent = lletra; return d
}

onMounted(() => {
  const stop = watch(xarxa, (x) => {
    if (!x) return
    queueMicrotask(() => stop())
    const { o, s, e, n } = x.graf.bbox
    pintaOmbra()
    const m = new MapLibre({
      container: el.value!, center: [2.1685, 41.3955], zoom: 15, bearing: -45, minZoom: 13.5, maxZoom: 19, attributionControl: false,
      maxBounds: [o - 0.012, s - 0.01, e + 0.012, n + 0.01],
      style: {
        version: 8,
        sources: {
          carrers: { type: 'geojson', data: '/data/carrers.json', attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' },
          verds: { type: 'geojson', data: '/data/verds.json' }, arbres: { type: 'geojson', data: '/data/arbres.json' }, edificis: { type: 'geojson', data: '/data/edificis.json' },
          fora: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[1.9, 41.2], [2.4, 41.2], [2.4, 41.6], [1.9, 41.6], [1.9, 41.2]], [[o, s], [o, n], [e, n], [e, s], [o, s]]] } } },
          curta: { type: 'geojson', data: buit }, fresca: { type: 'geojson', data: buit },
        },
        layers: [
          { id: 'fons', type: 'background', paint: { 'background-color': '#ffeeb8' } },
          { id: 'verds', type: 'fill', source: 'verds', paint: { 'fill-color': '#c3dda0' } },
          { id: 'carrers', type: 'line', source: 'carrers', layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': '#fffaf0', 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 14, 2, 19, ['match', ['get', 'c'], ['primary', 'secondary'], 60, 34]] } },
          { id: 'arbres', type: 'circle', source: 'arbres', minzoom: 15.5, paint: { 'circle-color': '#4f8a3c', 'circle-opacity': 0.55, 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 15.5, 1.5, 19, 14] } },
          { id: 'edificis', type: 'fill', source: 'edificis', paint: { 'fill-color': '#f8faf7', 'fill-outline-color': '#c4d1c7' } },
          { id: 'fora', type: 'fill', source: 'fora', paint: { 'fill-color': '#dde8e0' } },
          { id: 'fora-vora', type: 'line', source: 'fora', paint: { 'line-color': '#6f8577', 'line-width': 2, 'line-dasharray': [3, 2] } },
          { id: 'fresca-vora', type: 'line', source: 'fresca', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 11 } },
          { id: 'curta-vora', type: 'line', source: 'curta', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 8 } },
          { id: 'fresca', type: 'line', source: 'fresca', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#d0134f', 'line-width': 7 } },
          { id: 'curta', type: 'line', source: 'curta', layout: { 'line-join': 'round' }, paint: { 'line-color': '#10291e', 'line-width': 4, 'line-dasharray': [1.6, 1] } },
          { id: 'edificis3d', type: 'fill-extrusion', source: 'edificis', layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': '#ebf2ec', 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.82 } },
          { id: 'noms', type: 'symbol', source: 'carrers', minzoom: 14.6, filter: ['!=', ['get', 'nom'], ''], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'nom'], 'text-size': 12.5, 'text-font': ['Atkinson Hyperlegible'], 'symbol-spacing': 320 },
            paint: { 'text-color': '#10291e', 'text-halo-color': '#fff', 'text-halo-width': 1.8 } },
        ],
      },
    })
    m.addControl(new AttributionControl({ compact: false }), 'bottom-right')
    m.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
    m.on('load', () => {
      m.addSource('ombra', { type: 'canvas', canvas: llenc, animate: false, coordinates: [[o, n], [e, n], [e, s], [o, s]] })
      m.addLayer({ id: 'ombra', type: 'raster', source: 'ombra', paint: { 'raster-opacity': 0.68, 'raster-fade-duration': 0 } }, 'arbres')
      pins.origen = new Marker({ element: pin('pin-a', 'A') }).setLngLat(viatge.puntOrigen).addTo(m)
      pins.desti = new Marker({ element: pin('pin-b', 'B') }).setLngLat(viatge.puntDesti).addTo(m)
      llest.value = true; pintaOmbra(); pintaRutes(); enquadra()
    })
    m.on('click', (ev) => {
      if (!triant.value) return
      const { lng, lat } = ev.lngLat
      posaLloc(triant.value, 'mapa', [lng, lat]); triant.value = ''
    })
    mapa.value = m
  }, { immediate: true })
})
watch(mascara, pintaOmbra)
watch([rutes, triada], pintaRutes)
watch(() => [viatge.puntOrigen, viatge.puntDesti], enquadra)
watch(triant, (v) => { if (mapa.value) mapa.value.getCanvas().style.cursor = v ? 'crosshair' : '' })
onBeforeUnmount(() => mapa.value?.remove())
</script>

<template>
  <section class="mapa" :aria-label="t.ruta.mapa">
    <div ref="el" class="mapa-llenc" />
    <p v-if="!llest" class="mapa-avis">{{ t.ruta.carregant }}</p>
    <p v-else-if="triant" class="mapa-avis">{{ t.ruta.tocaMapa }} <button class="enllac" @click="triant = ''">{{ t.ruta.cancella }}</button></p>
    <div class="mapa-peu">
      <span class="llegenda"><i class="mostra sol" />{{ t.ruta.sol }}<i class="mostra ombra" />{{ t.ruta.ombraLlegenda }}</span>
      <button class="boto petit" :aria-pressed="a3d" @click="canvia3d">{{ a3d ? t.ruta.vista2d : t.ruta.vista3d }}</button>
    </div>
  </section>
</template>
