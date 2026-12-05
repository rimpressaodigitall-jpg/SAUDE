export type UserRole = 'secretary' | 'driver' | 'patient' | 'maintenance';

export interface PatientAddress {
  street: string;
  number: string;
  neighborhood: string;
  villageOrSítio: string;
  reference: string;
  city: string;
  lat?: number;
  lng?: number;
}

export interface Patient {
  id: string;
  fullName: string;
  cpf: string;
  cns: string;
  birthDate: string;
  phone: string;
  companion: string;
  accessibilityNotes: string;
  departureLocation?: string;
  intermediateStop?: string;
  destination?: string;
  address: PatientAddress;
  createdAt?: string;
}

export interface Driver {
  id: string;
  name: string;
  cpf: string; // Login key for driver
  phone: string;
  vehicle: string;
  licensePlate: string;
  active: boolean;
  currentLat?: number;
  currentLng?: number;
}

export type TripStatus = 
  | 'scheduled' 
  | 'boarding' 
  | 'departed' 
  | 'arrived' 
  | 'waiting_return' 
  | 'return_started' 
  | 'completed';

export interface Trip {
  id: string;
  date: string;
  time: string;
  departureLocation: string;
  stopPoints: string;
  destination: string;
  specialtyOrReason: string;
  driverId: string;
  status: TripStatus;
  patientIds: string[];
  destinationLat?: number;
  destinationLng?: number;
  routeWaypoints?: Array<{ lat: number; lng: number; label: string; locationType?: string }>;
}

export interface TripPatientStatus {
  id: string;
  tripId: string;
  patientId: string;
  status: TripStatus;
  consultationFinished: boolean;
  consultationFinishedAt?: string;
  consultationObservation?: string;
}

export interface ReturnAlert {
  id: string;
  tripId: string;
  patientId: string;
  patientName: string;
  timestamp: string;
  observation: string;
  status: 'pending' | 'acknowledged';
  driverId: string;
}

export interface SecretariatUser {
  id: string;
  name: string;
  cpf: string; // Login key for secretary
  email: string;
  password?: string; // default '1234'
  mustChangePassword?: boolean;
  roleTitle: string;
}

export interface LocationItem {
  id: string;
  name: string;
  type: 'Partida' | 'Ponto de Apoio' | 'Destino';
  address: string;
  lat?: number;
  lng?: number;
}

