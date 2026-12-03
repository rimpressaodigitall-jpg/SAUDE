import { Patient, Driver, Trip, TripPatientStatus, ReturnAlert, SecretariatUser } from './types';

export const INITIAL_SECRETARIES: SecretariatUser[] = [
  { 
    id: 'sec-1', 
    name: 'Maria Francisca da Silva', 
    cpf: '111.111.111-11',
    email: 'francisca.saude@inhapi.al.gov.br', 
    password: '1234', 
    mustChangePassword: true, 
    roleTitle: 'Secretária Executiva de Saúde (Perfil 1)' 
  },
  { 
    id: 'sec-2', 
    name: 'José Carlos de Oliveira', 
    cpf: '222.222.222-22',
    email: 'carlos.tfd@inhapi.al.gov.br', 
    password: '1234', 
    mustChangePassword: true, 
    roleTitle: 'Coordenador de TFD e Viagens (Perfil 2)' 
  },
  { 
    id: 'sec-3', 
    name: 'Ana Paula Medeiros', 
    cpf: '333.333.333-33',
    email: 'anapaula.reg@inhapi.al.gov.br', 
    password: '1234', 
    mustChangePassword: true, 
    roleTitle: 'Regulação e Marcação (Perfil 3)' 
  }
];

export const INITIAL_DRIVERS: Driver[] = [];
export const INITIAL_PATIENTS: Patient[] = [];
export const INITIAL_TRIPS: Trip[] = [];
export const INITIAL_TRIP_PATIENT_STATUS: TripPatientStatus[] = [];
export const INITIAL_RETURN_ALERTS: ReturnAlert[] = [];
