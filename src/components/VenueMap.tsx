'use client'
import 'leaflet/dist/leaflet.css'
import React, { useEffect, useRef } from 'react'

export type MapVenue = { id: number; name: string; slug: string; lat: number; lng: number; types: string[]; address: string; events: number }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/**
 * Interactive map of venues. Uses Leaflet with OpenStreetMap tiles: free to use with the credit shown on the map,
 * no account or key needed.
 */
export function VenueMap({ venues }: { venues: MapVenue[] }) {
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let map: import('leaflet').Map | undefined
    let cancelled = false
    ;(async () => {
      const L = (await import('leaflet')).default
      if (cancelled || !el.current) return
      map = L.map(el.current, { scrollWheelZoom: false, zoomControl: true })
      map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map)
      const icon = (n: number) =>
        L.divIcon({
          className: 'map-pin',
          html: `<span class="map-pin__dot${n ? ' map-pin__dot--events' : ''}" aria-hidden="true"></span>`,
          iconSize: [30, 40],
          iconAnchor: [15, 38],
          popupAnchor: [0, -34],
        })
      const bounds: [number, number][] = []
      for (const v of venues) {
        const m = L.marker([v.lat, v.lng], { icon: icon(v.events), title: v.name, alt: v.name, keyboard: true }).addTo(map)
        m.bindPopup(
          `<div class="map-popup"><p class="map-popup__type">${esc(v.types.join(' · '))}</p>` +
            `<p class="map-popup__name"><a href="/venues/${encodeURIComponent(v.slug)}">${esc(v.name)}</a></p>` +
            `<p class="map-popup__addr">${esc(v.address)}</p>` +
            (v.events ? `<p class="map-popup__events"><a href="/venues/${encodeURIComponent(v.slug)}#venue-events">${v.events} upcoming event${v.events === 1 ? '' : 's'}</a></p>` : '') +
            `</div>`,
        )
        bounds.push([v.lat, v.lng])
      }
      if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 })
      else map.setView(bounds[0] ?? [50.784, -0.676], bounds.length ? 15 : 13)
      // Scroll-wheel zoom only once someone clicks the map, so the page still scrolls normally
      map.once('focus', () => map?.scrollWheelZoom.enable())
      map.on('click', () => map?.scrollWheelZoom.enable())
    })()
    return () => {
      cancelled = true
      map?.remove()
    }
  }, [venues])

  return (
    <div className="venue-map">
      <div ref={el} className="venue-map__canvas" role="region" aria-label="Map of venues. Use the list view for a text version." />
      <p className="venue-map__key">
        <span className="map-pin__dot map-pin__dot--events" aria-hidden="true" /> Has upcoming events
        <span className="map-pin__dot" aria-hidden="true" /> Venue
      </p>
    </div>
  )
}
