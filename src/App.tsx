/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  collection, doc, setDoc, deleteDoc, onSnapshot, updateDoc, getDocs 
} from 'firebase/firestore';
import { db, testConnection } from './firebase';
import { UserRole, Patient, Driver, Trip, ReturnAlert, SecretariatUser, TripStatus, LocationItem } from './types';
import { 
  INITIAL_PATIENTS, INITIAL_DRIVERS, INITIAL_TRIPS, INITIAL_RETURN_ALERTS, INITIAL_SECRETARIES 
} from './seedData';
import { Header } from './components/Header';
import { SecretariatPortal } from './components/SecretariatPortal';
import { DriverPortal } from './components/DriverPortal';
import { PatientPortal } from './components/PatientPortal';
import { MaintenancePortal } from './components/MaintenancePortal';
import { AuthGate } from './components/AuthGate';
import { OfflineIndicator } from './components/OfflineIndicator';
import { playAlertChime } from './utils/audio';

const INITIAL_LOCATIONS: LocationItem[] = [
  { id: 'loc-1', name: 'Inhapi - Sede (SMS)', type: 'Partida', address: 'Centro, Inhapi - AL', lat: -9.3245, lng: -37.7680 },
  { id: 'loc-2', name: 'Ponto de Apoio (Base TFD)', type: 'Ponto de Apoio', address: 'Base Central TFD', lat: -9.5715, lng: -36.7820 },
  { id: 'loc-3', name: 'Hospital Universitário - Maceió', type: 'Destino', address: 'Maceió - AL', lat: -9.6658, lng: -35.7350 }
];

export default function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('secretary');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activeSecretaryId, setActiveSecretaryId] = useState<string>(INITIAL_SECRETARIES[0].id);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(true);

  // Data states
  const [patients, setPatients] = useState<Patient[]>(INITIAL_PATIENTS);
  const [drivers, setDrivers] = useState<Driver[]>(INITIAL_DRIVERS);
  const [trips, setTrips] = useState<Trip[]>(INITIAL_TRIPS);
  const [returnAlerts, setReturnAlerts] = useState<ReturnAlert[]>(INITIAL_RETURN_ALERTS);
  const [secretaries, setSecretaries] = useState<SecretariatUser[]>(INITIAL_SECRETARIES);
  const [locations, setLocations] = useState<LocationItem[]>(INITIAL_LOCATIONS);
  const [authenticatedEntityId, setAuthenticatedEntityId] = useState<string | undefined>();
  const [previousAlertsCount, setPreviousAlertsCount] = useState<number>(0);

  // Test connection on mount and set up real-time Firestore listeners
  useEffect(() => {
    testConnection().then(connected => {
      setIsFirebaseConnected(connected);
    });

    const seedAllCollections = async () => {
      try {
        const patSnap = await getDocs(collection(db, 'patients'));
        if (patSnap.empty) {
          for (const p of INITIAL_PATIENTS) {
            await setDoc(doc(db, 'patients', p.id), p);
          }
        }

        const drvSnap = await getDocs(collection(db, 'drivers'));
        if (drvSnap.empty) {
          for (const d of INITIAL_DRIVERS) {
            await setDoc(doc(db, 'drivers', d.id), d);
          }
        }

        const tripSnap = await getDocs(collection(db, 'trips'));
        if (tripSnap.empty) {
          for (const t of INITIAL_TRIPS) {
            await setDoc(doc(db, 'trips', t.id), t);
          }
        }

        const alertSnap = await getDocs(collection(db, 'return_alerts'));
        if (alertSnap.empty) {
          for (const a of INITIAL_RETURN_ALERTS) {
            await setDoc(doc(db, 'return_alerts', a.id), a);
          }
        }

        const secSnap = await getDocs(collection(db, 'secretaries'));
        if (secSnap.empty) {
          for (const s of INITIAL_SECRETARIES) {
            await setDoc(doc(db, 'secretaries', s.id), s);
          }
        }

        const locSnap = await getDocs(collection(db, 'locations'));
        if (locSnap.empty) {
          for (const l of INITIAL_LOCATIONS) {
            await setDoc(doc(db, 'locations', l.id), l);
          }
        }
      } catch (err) {
        console.warn('Firestore seeding warning:', err);
      }
    };

    seedAllCollections();

    // Real-time listeners
    const unsubPatients = onSnapshot(collection(db, 'patients'), snap => {
      const list: Patient[] = [];
      snap.forEach(docSnap => list.push(docSnap.data() as Patient));
      setPatients(list);
    }, err => console.warn('Patients snapshot error:', err));

    const unsubDrivers = onSnapshot(collection(db, 'drivers'), snap => {
      const list: Driver[] = [];
      snap.forEach(docSnap => list.push(docSnap.data() as Driver));
      setDrivers(list);
    }, err => console.warn('Drivers snapshot error:', err));

    const unsubTrips = onSnapshot(collection(db, 'trips'), snap => {
      const list: Trip[] = [];
      snap.forEach(docSnap => list.push(docSnap.data() as Trip));
      setTrips(list);
    }, err => console.warn('Trips snapshot error:', err));

    const unsubAlerts = onSnapshot(collection(db, 'return_alerts'), snap => {
      const list: ReturnAlert[] = [];
      snap.forEach(docSnap => list.push(docSnap.data() as ReturnAlert));
      
      const pendingList = list.filter(a => a.status === 'pending');
      if (pendingList.length > previousAlertsCount && soundEnabled) {
        playAlertChime();
      }
      setPreviousAlertsCount(pendingList.length);
      setReturnAlerts(list);
    }, err => console.warn('Alerts snapshot error:', err));

    const unsubSecs = onSnapshot(collection(db, 'secretaries'), snap => {
      const list: SecretariatUser[] = [];
      snap.forEach(docSnap => list.push(docSnap.data() as SecretariatUser));
      setSecretaries(list);
    }, err => console.warn('Secretaries snapshot error:', err));

    const unsubLocs = onSnapshot(collection(db, 'locations'), snap => {
      const list: LocationItem[] = [];
      snap.forEach(docSnap => list.push(docSnap.data() as LocationItem));
      setLocations(list);
    }, err => console.warn('Locations snapshot error:', err));

    return () => {
      unsubPatients();
      unsubDrivers();
      unsubTrips();
      unsubAlerts();
      unsubSecs();
      unsubLocs();
    };
  }, [soundEnabled, previousAlertsCount]);

  // Check URL params for direct patient link sharing on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRole = params.get('role');
    const urlCpf = params.get('cpf');
    if (urlRole === 'patient' && urlCpf) {
      setCurrentRole('patient');
      const foundPat = patients.find(p => p.cpf.trim() === urlCpf.trim());
      if (foundPat) {
        setAuthenticatedEntityId(foundPat.id);
        setIsAuthenticated(true);
      }
    }
  }, [patients]);

  // CRUD operations
  const handleSavePatient = async (patient: Patient) => {
    try {
      await setDoc(doc(db, 'patients', patient.id), patient);
    } catch (e) {
      console.error('Error saving patient:', e);
      setPatients(prev => {
        const idx = prev.findIndex(p => p.id === patient.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = patient;
          return copy;
        }
        return [...prev, patient];
      });
    }
  };

  const handleDeletePatient = async (id: string) => {
    setPatients(prev => prev.filter(p => p.id !== id));
    try {
      await deleteDoc(doc(db, 'patients', id));
    } catch (e) {
      console.error('Error deleting patient:', e);
    }
  };

  const handleSaveTrip = async (trip: Trip) => {
    try {
      await setDoc(doc(db, 'trips', trip.id), trip);
    } catch (e) {
      console.error('Error saving trip:', e);
      setTrips(prev => {
        const idx = prev.findIndex(t => t.id === trip.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = trip;
          return copy;
        }
        return [...prev, trip];
      });
    }
  };

  const handleDeleteTrip = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'trips', id));
    } catch (e) {
      console.error('Error deleting trip:', e);
      setTrips(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleSaveDriver = async (driver: Driver) => {
    try {
      await setDoc(doc(db, 'drivers', driver.id), driver);
    } catch (e) {
      console.error('Error saving driver:', e);
      setDrivers(prev => {
        const idx = prev.findIndex(d => d.id === driver.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = driver;
          return copy;
        }
        return [...prev, driver];
      });
    }
  };

  const handleDeleteDriver = async (id: string) => {
    setDrivers(prev => prev.filter(d => d.id !== id));
    try {
      await deleteDoc(doc(db, 'drivers', id));
    } catch (e) {
      console.error('Error deleting driver:', e);
    }
  };

  const handleUpdateTripStatus = async (tripId: string, status: TripStatus) => {
    try {
      await setDoc(doc(db, 'trips', tripId), { status }, { merge: true });
    } catch (e) {
      console.error('Error updating trip status:', e);
      setTrips(prev => prev.map(t => t.id === tripId ? { ...t, status } : t));
    }
  };

  const handleSaveRoute = async (tripId: string, waypoints: Array<{ lat: number; lng: number; label: string; locationType?: string }>, destLat?: number, destLng?: number) => {
    try {
      const updateData: any = { routeWaypoints: waypoints };
      if (destLat !== undefined) updateData.destinationLat = destLat;
      if (destLng !== undefined) updateData.destinationLng = destLng;
      await setDoc(doc(db, 'trips', tripId), updateData, { merge: true });
    } catch (e) {
      console.error('Error saving route waypoints:', e);
      setTrips(prev => prev.map(t => t.id === tripId ? { ...t, routeWaypoints: waypoints, destinationLat: destLat ?? t.destinationLat, destinationLng: destLng ?? t.destinationLng } : t));
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      await setDoc(doc(db, 'return_alerts', alertId), { status: 'acknowledged' }, { merge: true });
    } catch (e) {
      console.error('Error acknowledging alert:', e);
      setReturnAlerts(prev => prev.map(a => a.id === alertId ? { ...a, status: 'acknowledged' } : a));
    }
  };

  const handleSubmitReturnAlert = async (alertData: Omit<ReturnAlert, 'id'>) => {
    const alertId = `alert-${Date.now()}`;
    const newAlert: ReturnAlert = { ...alertData, id: alertId };
    try {
      await setDoc(doc(db, 'return_alerts', alertId), newAlert);
      if (soundEnabled) {
        playAlertChime();
      }
    } catch (e) {
      console.error('Error submitting return alert:', e);
      setReturnAlerts(prev => [...prev, newAlert]);
    }
  };

  const handleUpdateSecretaryPassword = async (secId: string, newPass: string) => {
    try {
      await setDoc(doc(db, 'secretaries', secId), { password: newPass, mustChangePassword: false }, { merge: true });
      setSecretaries(prev => prev.map(s => s.id === secId ? { ...s, password: newPass, mustChangePassword: false } : s));
    } catch (e) {
      console.error('Error updating secretary password:', e);
      setSecretaries(prev => prev.map(s => s.id === secId ? { ...s, password: newPass, mustChangePassword: false } : s));
    }
  };

  const handleAddSecretary = async (sec: SecretariatUser) => {
    try {
      await setDoc(doc(db, 'secretaries', sec.id), sec);
    } catch (e) {
      console.error('Error adding secretary:', e);
      setSecretaries(prev => [...prev, sec]);
    }
  };

  const handleDeleteSecretary = async (secId: string) => {
    setSecretaries(prev => prev.filter(s => s.id !== secId));
    try {
      await deleteDoc(doc(db, 'secretaries', secId));
    } catch (e) {
      console.error('Error deleting secretary:', e);
    }
  };

  const handleResetPasswordMaster = async (userId: string, newPass: string, userType: 'secretary' | 'driver') => {
    if (userType === 'secretary') {
      await handleUpdateSecretaryPassword(userId, newPass);
    }
  };

  const handleSaveLocation = async (loc: LocationItem) => {
    setLocations(prev => {
      const idx = prev.findIndex(l => l.id === loc.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = loc;
        return copy;
      }
      return [...prev, loc];
    });
    try {
      await setDoc(doc(db, 'locations', loc.id), loc);
    } catch (e) {
      console.error('Error saving location:', e);
    }
  };

  const handleDeleteLocation = async (id: string) => {
    setLocations(prev => prev.filter(l => l.id !== id));
    try {
      await deleteDoc(doc(db, 'locations', id));
    } catch (e) {
      console.error('Error deleting location:', e);
    }
  };

  const pendingAlertsCount = returnAlerts.filter(a => a.status === 'pending').length;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-['Inter',sans-serif]">
      
      {/* Header */}
      <Header
        currentRole={currentRole}
        isAuthenticated={isAuthenticated}
        secretaries={secretaries}
        activeSecretaryId={activeSecretaryId}
        drivers={drivers}
        patients={patients}
        authenticatedEntityId={authenticatedEntityId}
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
        pendingAlertsCount={pendingAlertsCount}
      />

      {/* Main Content Portal / Auth Gate */}
      <main className="flex-1 pb-12">
        {!isAuthenticated ? (
          <AuthGate
            currentRole={currentRole}
            setRole={setCurrentRole}
            secretaries={secretaries}
            activeSecretaryId={activeSecretaryId}
            setActiveSecretaryId={setActiveSecretaryId}
            drivers={drivers}
            patients={patients}
            onLoginSuccess={(role, entityId) => {
              setCurrentRole(role);
              if (entityId) setAuthenticatedEntityId(entityId);
              if (role === 'secretary' && entityId) setActiveSecretaryId(entityId);
              setIsAuthenticated(true);
            }}
            onUpdateSecretaryPassword={handleUpdateSecretaryPassword}
          />
        ) : (
          <>
            <div className="max-w-7xl mx-auto px-4 pt-4 flex justify-end">
              <button
                onClick={() => setIsAuthenticated(false)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                🔐 Sair / Trocar Perfil
              </button>
            </div>

            {currentRole === 'secretary' && (
              <SecretariatPortal
                patients={patients}
                drivers={drivers}
                trips={trips}
                returnAlerts={returnAlerts}
                secretaries={secretaries}
                activeSecretaryId={activeSecretaryId}
                locations={locations}
                onSavePatient={handleSavePatient}
                onDeletePatient={handleDeletePatient}
                onSaveTrip={handleSaveTrip}
                onDeleteTrip={handleDeleteTrip}
                onSaveDriver={handleSaveDriver}
                onDeleteDriver={handleDeleteDriver}
                onAcknowledgeAlert={handleAcknowledgeAlert}
                onUpdateTripStatus={handleUpdateTripStatus}
                onSaveLocation={handleSaveLocation}
                onDeleteLocation={handleDeleteLocation}
              />
            )}

            {currentRole === 'driver' && (
              <DriverPortal
                drivers={drivers}
                trips={trips}
                patients={patients}
                returnAlerts={returnAlerts}
                locations={locations}
                onUpdateTripStatus={handleUpdateTripStatus}
                onSaveRoute={handleSaveRoute}
                onSaveLocation={handleSaveLocation}
                onDeleteLocation={handleDeleteLocation}
              />
            )}

            {currentRole === 'patient' && (
              <PatientPortal
                patients={patients}
                drivers={drivers}
                trips={trips}
                returnAlerts={returnAlerts}
                onSubmitReturnAlert={handleSubmitReturnAlert}
              />
            )}

            {currentRole === 'maintenance' && (
              <MaintenancePortal
                secretaries={secretaries}
                drivers={drivers}
                patients={patients}
                onAddSecretary={handleAddSecretary}
                onDeleteSecretary={handleDeleteSecretary}
                onDeleteDriver={handleDeleteDriver}
                onDeletePatient={handleDeletePatient}
                onResetPassword={handleResetPasswordMaster}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-6 border-t border-slate-800 text-xs text-center">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-semibold text-slate-300">Secretaria Municipal de Saúde • Prefeitura de Inhapi - AL</p>
          <p>Sistema de Transporte Fora de Domicílio (TFD) • Sincronização em Tempo Real via Firebase</p>
        </div>
      </footer>

      <OfflineIndicator />

    </div>
  );
}
