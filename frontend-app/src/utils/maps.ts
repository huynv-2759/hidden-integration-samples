/**
 * Google Maps Integration - WITHOUT using @googlemaps npm packages
 * Direct usage of Google Maps JavaScript API loaded via script tag
 * Custom implementations of geocoding, places, and directions
 */

declare global {
  interface Window {
    google: any;
  }
}

/**
 * Wait for Google Maps API to load
 */
function waitForGoogleMaps(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.maps) {
      resolve();
      return;
    }

    let attempts = 0;
    const maxAttempts = 50;
    const interval = setInterval(() => {
      attempts++;
      if (window.google && window.google.maps) {
        clearInterval(interval);
        resolve();
      } else if (attempts >= maxAttempts) {
        clearInterval(interval);
        reject(new Error('Google Maps failed to load'));
      }
    }, 100);
  });
}

/**
 * Custom Google Maps wrapper
 */
export class GoogleMapsClient {
  private apiKey: string;
  private loaded: boolean = false;

  constructor() {
    this.apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  }

  /**
   * Initialize map
   */
  async initMap(element: HTMLElement, options: any): Promise<any> {
    await waitForGoogleMaps();
    
    const map = new window.google.maps.Map(element, {
      zoom: options.zoom || 10,
      center: options.center || { lat: 0, lng: 0 },
      ...options,
    });

    return map;
  }

  /**
   * Geocode address to coordinates
   */
  async geocode(address: string): Promise<{ lat: number; lng: number }> {
    await waitForGoogleMaps();

    return new Promise((resolve, reject) => {
      const geocoder = new window.google.maps.Geocoder();
      
      geocoder.geocode({ address }, (results: any[], status: string) => {
        if (status === 'OK' && results[0]) {
          const location = results[0].geometry.location;
          resolve({
            lat: location.lat(),
            lng: location.lng(),
          });
        } else {
          reject(new Error(`Geocoding failed: ${status}`));
        }
      });
    });
  }

  /**
   * Reverse geocode coordinates to address
   */
  async reverseGeocode(lat: number, lng: number): Promise<string> {
    await waitForGoogleMaps();

    return new Promise((resolve, reject) => {
      const geocoder = new window.google.maps.Geocoder();
      const latlng = { lat, lng };

      geocoder.geocode({ location: latlng }, (results: any[], status: string) => {
        if (status === 'OK' && results[0]) {
          resolve(results[0].formatted_address);
        } else {
          reject(new Error(`Reverse geocoding failed: ${status}`));
        }
      });
    });
  }

  /**
   * Calculate distance between two points
   */
  async calculateDistance(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number }
  ): Promise<{ distance: string; duration: string }> {
    await waitForGoogleMaps();

    return new Promise((resolve, reject) => {
      const service = new window.google.maps.DistanceMatrixService();

      service.getDistanceMatrix(
        {
          origins: [new window.google.maps.LatLng(origin.lat, origin.lng)],
          destinations: [new window.google.maps.LatLng(destination.lat, destination.lng)],
          travelMode: 'DRIVING',
        },
        (response: any, status: string) => {
          if (status === 'OK' && response.rows[0]?.elements[0]) {
            const element = response.rows[0].elements[0];
            resolve({
              distance: element.distance.text,
              duration: element.duration.text,
            });
          } else {
            reject(new Error(`Distance calculation failed: ${status}`));
          }
        }
      );
    });
  }

  /**
   * Search places using Places API
   */
  async searchPlaces(query: string, location?: { lat: number; lng: number }): Promise<any[]> {
    await waitForGoogleMaps();

    return new Promise((resolve, reject) => {
      const service = new window.google.maps.places.PlacesService(
        document.createElement('div')
      );

      const request: any = {
        query,
      };

      if (location) {
        request.location = new window.google.maps.LatLng(location.lat, location.lng);
        request.radius = 5000; // 5km radius
      }

      service.textSearch(request, (results: any[], status: string) => {
        if (status === 'OK') {
          resolve(results);
        } else {
          reject(new Error(`Places search failed: ${status}`));
        }
      });
    });
  }

  /**
   * Get place details
   */
  async getPlaceDetails(placeId: string): Promise<any> {
    await waitForGoogleMaps();

    return new Promise((resolve, reject) => {
      const service = new window.google.maps.places.PlacesService(
        document.createElement('div')
      );

      service.getDetails({ placeId }, (place: any, status: string) => {
        if (status === 'OK') {
          resolve(place);
        } else {
          reject(new Error(`Get place details failed: ${status}`));
        }
      });
    });
  }

  /**
   * Autocomplete address
   */
  setupAutocomplete(input: HTMLInputElement, callback: (place: any) => void): any {
    waitForGoogleMaps().then(() => {
      const autocomplete = new window.google.maps.places.Autocomplete(input, {
        types: ['address'],
      });

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        callback(place);
      });

      return autocomplete;
    });
  }

  /**
   * Add marker to map
   */
  addMarker(map: any, position: { lat: number; lng: number }, options?: any): any {
    return new window.google.maps.Marker({
      position,
      map,
      ...options,
    });
  }

  /**
   * Draw route on map
   */
  async drawRoute(
    map: any,
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number }
  ): Promise<any> {
    await waitForGoogleMaps();

    return new Promise((resolve, reject) => {
      const directionsService = new window.google.maps.DirectionsService();
      const directionsRenderer = new window.google.maps.DirectionsRenderer();
      
      directionsRenderer.setMap(map);

      directionsService.route(
        {
          origin: new window.google.maps.LatLng(origin.lat, origin.lng),
          destination: new window.google.maps.LatLng(destination.lat, destination.lng),
          travelMode: 'DRIVING',
        },
        (response: any, status: string) => {
          if (status === 'OK') {
            directionsRenderer.setDirections(response);
            resolve(response);
          } else {
            reject(new Error(`Directions request failed: ${status}`));
          }
        }
      );
    });
  }
}

// Singleton instance
export const googleMaps = new GoogleMapsClient();

export default googleMaps;
