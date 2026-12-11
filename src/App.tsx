/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { 
  collection, doc, setDoc, deleteDoc, onSnapshot, getDoc, getDocs 
} from 'firebase/firestore';
import { db, testConnection, sanitizeForFirestore, buildFirestoreErrorInfo, OperationType } from './firebase';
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
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    return (localStorage.getItem('inhapi_current_role') as UserRole) || 'secretary';
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('inhapi_is_authenticated') === 'true';
  });
  const [authenticatedEntityId, setAuthenticatedEntityId] = useState<string | undefined>(() => {
    return localStorage.getItem('inhapi_auth_entity_id') || undefined;
  });
  const [activeSecretaryId, setActiveSecretaryId] = useState<string>(INITIAL_SECRETARIES[0].id);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const reportFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
    const info = buildFirestoreErrorInfo(error, operationType, path);
    if (info.error.includes('Missing or insufficient permissions') || info.error.includes('permission')) {
      console.warn(`Firestore Permission Warning (${path}): `, info.error);
      // Keep optimistic local update working seamlessly
      return;
    }
    console.error('Firestore Error: ', JSON.stringify(info));
    setDbError(`Erro ao sincronizar (${path || 'firestore'}): ${info.error}`);
  };

  // Data states with localStorage fallback persistence
  const [patients, setPatients] = useState<Patient[]>(() => {
    const saved = localStorage.getItem('inhapi_patients');
    return saved ? JSON.parse(saved) : INITIAL_PATIENTS;
  });
  const [drivers, setDrivers] = useState<Driver[]>(() => {
    const saved = localStorage.getItem('inhapi_drivers');
    return saved ? JSON.parse(saved) : INITIAL_DRIVERS;
  });
  const [trips, setTrips] = useState<Trip[]>(() => {
    const saved = localStorage.getItem('inhapi_trips');
    return saved ? JSON.parse(saved) : INITIAL_TRIPS;
  });
  const [returnAlerts, setReturnAlerts] = useState<ReturnAlert[]>(() => {
    const saved = localStorage.getItem('inhapi_return_alerts');
    return saved ? JSON.parse(saved) : INITIAL_RETURN_ALERTS;
  });
  const [secretaries, setSecretaries] = useState<SecretariatUser[]>(() => {
    const saved = localStorage.getItem('inhapi_secretaries');
    return saved ? JSON.parse(saved) : INITIAL_SECRETARIES;
  });
  const [locations, setLocations] = useState<LocationItem[]>(() => {
    const saved = localStorage.getItem('inhapi_locations');
    return saved ? JSON.parse(saved) : INITIAL_LOCATIONS;
  });

  useEffect(() => { localStorage.setItem('inhapi_patients', JSON.stringify(patients)); }, [patients]);
  useEffect(() => { localStorage.setItem('inhapi_drivers', JSON.stringify(drivers)); }, [drivers]);
  useEffect(() => { localStorage.setItem('inhapi_trips', JSON.stringify(trips)); }, [trips]);
  useEffect(() => { localStorage.setItem('inhapi_return_alerts', JSON.stringify(returnAlerts)); }, [returnAlerts]);
  useEffect(() => { localStorage.setItem('inhapi_secretaries', JSON.stringify(secretaries)); }, [secretaries]);
  useEffect(() => { localStorage.setItem('inhapi_locations', JSON.stringify(locations)); }, [locations]);


  const [maintenancePass, setMaintenancePass] = useState<string>(() => localStorage.getItem('inhapi_maintenance_pass') || '1234');
  const [mustChangeMaintenancePass, setMustChangeMaintenancePass] = useState<boolean>(() => localStorage.getItem('inhapi_maintenance_must_change') !== 'false');

  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const previousAlertsCountRef = useRef<number>(0);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // Test connection on mount and set up real-time Firestore listeners (once)
  useEffect(() => {
    testConnection().then(connected => {
      setIsFirebaseConnected(connected);
      if (!connected) {
        setDbError('Sem conexão ou permissão no Firestore. Verifique as regras de segurança do Firebase.');
      }
    });

    const seedAllCollectionsOnce = async () => {
      let seededExists = false;
      try {
        const seededSnap = await getDoc(doc(db, 'settings', 'seeded'));
        seededExists = seededSnap.exists();
      } catch (err) {
        console.warn('Seed check skipped due to permissions or offline state:', err);
        return;
      }

      if (seededExists) return;

      try {
        const patSnap = await getDocs(collection(db, 'patients'));
        if (patSnap.empty) {
          for (const p of INITIAL_PATIENTS) {
            await setDoc(doc(db, 'patients', p.id), sanitizeForFirestore(p));
          }
        }

        const drvSnap = await getDocs(collection(db, 'drivers'));
        if (drvSnap.empty) {
          for (const d of INITIAL_DRIVERS) {
            await setDoc(doc(db, 'drivers', d.id), sanitizeForFirestore(d));
          }
        }

        const tripSnap = await getDocs(collection(db, 'trips'));
        if (tripSnap.empty) {
          for (const t of INITIAL_TRIPS) {
            await setDoc(doc(db, 'trips', t.id), sanitizeForFirestore(t));
          }
        }

        const alertSnap = await getDocs(collection(db, 'return_alerts'));
        if (alertSnap.empty) {
          for (const a of INITIAL_RETURN_ALERTS) {
            await setDoc(doc(db, 'return_alerts', a.id), sanitizeForFirestore(a));
          }
        }

        const secSnap = await getDocs(collection(db, 'secretaries'));
        if (secSnap.empty) {
          for (const s of INITIAL_SECRETARIES) {
            await setDoc(doc(db, 'secretaries', s.id), sanitizeForFirestore(s));
          }
        }

        const locSnap = await getDocs(collection(db, 'locations'));
        if (locSnap.empty) {
          for (const l of INITIAL_LOCATIONS) {
            await setDoc(doc(db, 'locations', l.id), sanitizeForFirestore(l));
          }
        }

        await setDoc(doc(db, 'settings', 'seeded'), { initialized: true, seededAt: new Date().toISOString() });
        setDbError(null);
      } catch (err) {
        console.warn('Seeding write warning (check Firebase rules):', err);
      }
    };

    seedAllCollectionsOnce();

    // Real-time listeners with local state protection
    const unsubPatients = onSnapshot(collection(db, 'patients'), snap => {
      if (!snap.empty) {
        const list: Patient[] = [];
        snap.forEach(docSnap => list.push(docSnap.data() as Patient));
        setPatients(list);
      }
      setDbError(null);
    }, err => reportFirestoreError(err, OperationType.LIST, 'patients'));

    const unsubDrivers = onSnapshot(collection(db, 'drivers'), snap => {
      if (!snap.empty) {
        const list: Driver[] = [];
        snap.forEach(docSnap => list.push(docSnap.data() as Driver));
        setDrivers(list);
      }
    }, err => reportFirestoreError(err, OperationType.LIST, 'drivers'));

    const unsubTrips = onSnapshot(collection(db, 'trips'), snap => {
      if (!snap.empty) {
        const list: Trip[] = [];
        snap.forEach(docSnap => list.push(docSnap.data() as Trip));
        setTrips(list);
      }
    }, err => reportFirestoreError(err, OperationType.LIST, 'trips'));

    const unsubAlerts = onSnapshot(collection(db, 'return_alerts'), snap => {
      if (!snap.empty) {
        const list: ReturnAlert[] = [];
        snap.forEach(docSnap => list.push(docSnap.data() as ReturnAlert));

        const pendingList = list.filter(a => a.status === 'pending');
        if (pendingList.length > previousAlertsCountRef.current && soundEnabledRef.current) {
          playAlertChime();
        }
        previousAlertsCountRef.current = pendingList.length;
        setReturnAlerts(list);
      }
    }, err => reportFirestoreError(err, OperationType.LIST, 'return_alerts'));

    const unsubSecs = onSnapshot(collection(db, 'secretaries'), snap => {
      if (!snap.empty) {
        const list: SecretariatUser[] = [];
        snap.forEach(docSnap => list.push(docSnap.data() as SecretariatUser));
        setSecretaries(list);
      }
    }, err => reportFirestoreError(err, OperationType.LIST, 'secretaries'));

    const unsubLocs = onSnapshot(collection(db, 'locations'), snap => {
      if (!snap.empty) {
        const list: LocationItem[] = [];
        snap.forEach(docSnap => list.push(docSnap.data() as LocationItem));
        setLocations(list);
      }
    }, err => {
      console.warn('Locations snapshot permission warning:', err);
    });

    const unsubMaintSettings = onSnapshot(doc(db, 'settings', 'maintenance'), docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() as { maintenancePassword?: string; mustChangePassword?: boolean };
        if (data.maintenancePassword) {
          setMaintenancePass(data.maintenancePassword);
          localStorage.setItem('inhapi_maintenance_pass', data.maintenancePassword);
        }
        if (typeof data.mustChangePassword === 'boolean') {
          setMustChangeMaintenancePass(data.mustChangePassword);
          localStorage.setItem('inhapi_maintenance_must_change', String(data.mustChangePassword));
        }
      }
    }, () => { /* optional fallback handled below */ });

    return () => {
      unsubPatients();
      unsubDrivers();
      unsubTrips();
      unsubAlerts();
      unsubSecs();
      unsubLocs();
      unsubMaintSettings();
    };
  }, []);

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

  // CRUD operations with optimistic local updates
  const handleSavePatient = async (patient: Patient) => {
    const clean = sanitizeForFirestore(patient);
    setPatients(prev => {
      const idx = prev.findIndex(p => p.id === clean.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = clean;
        return copy;
      }
      return [...prev, clean];
    });
    try {
      await setDoc(doc(db, 'patients', clean.id), clean);
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.WRITE, `patients/${clean.id}`);
    }
  };

  const handleDeletePatient = async (id: string) => {
    setPatients(prev => prev.filter(p => p.id !== id));
    try {
      await deleteDoc(doc(db, 'patients', id));
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.DELETE, `patients/${id}`);
    }
  };

  const handleSaveTrip = async (trip: Trip) => {
    const clean = sanitizeForFirestore(trip);
    setTrips(prev => {
      const idx = prev.findIndex(t => t.id === clean.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = clean;
        return copy;
      }
      return [...prev, clean];
    });
    try {
      await setDoc(doc(db, 'trips', clean.id), clean);
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.WRITE, `trips/${clean.id}`);
    }
  };

  const handleDeleteTrip = async (id: string) => {
    setTrips(prev => prev.filter(t => t.id !== id));
    try {
      await deleteDoc(doc(db, 'trips', id));
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.DELETE, `trips/${id}`);
    }
  };

  const handleSaveDriver = async (driver: Driver) => {
    const clean = sanitizeForFirestore(driver);
    setDrivers(prev => {
      const idx = prev.findIndex(d => d.id === clean.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = clean;
        return copy;
      }
      return [...prev, clean];
    });
    try {
      await setDoc(doc(db, 'drivers', clean.id), clean);
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.WRITE, `drivers/${clean.id}`);
    }
  };

  const handleDeleteDriver = async (id: string) => {
    setDrivers(prev => prev.filter(d => d.id !== id));
    try {
      await deleteDoc(doc(db, 'drivers', id));
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.DELETE, `drivers/${id}`);
    }
  };

  const handleUpdateTripStatus = async (tripId: string, status: TripStatus) => {
    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, status } : t));
    try {
      await setDoc(doc(db, 'trips', tripId), { status }, { merge: true });
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.UPDATE, `trips/${tripId}`);
    }
  };

  const handleSaveRoute = async (tripId: string, waypoints: Array<{ lat: number; lng: number; label: string; locationType?: string }>, destLat?: number, destLng?: number) => {
    setTrips(prev => prev.map(t => {
      if (t.id === tripId) {
        return {
          ...t,
          routeWaypoints: waypoints,
          destinationLat: destLat !== undefined ? destLat : t.destinationLat,
          destinationLng: destLng !== undefined ? destLng : t.destinationLng
        };
      }
      return t;
    }));
    try {
      const updateData: any = sanitizeForFirestore({ routeWaypoints: waypoints });
      if (destLat !== undefined) updateData.destinationLat = destLat;
      if (destLng !== undefined) updateData.destinationLng = destLng;
      await setDoc(doc(db, 'trips', tripId), updateData, { merge: true });
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.UPDATE, `trips/${tripId}`);
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    setReturnAlerts(prev => prev.map(a => a.id === alertId ? { ...a, status: 'acknowledged' } : a));
    try {
      await setDoc(doc(db, 'return_alerts', alertId), { status: 'acknowledged' }, { merge: true });
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.UPDATE, `return_alerts/${alertId}`);
    }
  };

  const handleSubmitReturnAlert = async (alertData: Omit<ReturnAlert, 'id'>) => {
    const alertId = `alert-${Date.now()}`;
    const newAlert: ReturnAlert = sanitizeForFirestore({ ...alertData, id: alertId });
    setReturnAlerts(prev => [...prev, newAlert]);
    try {
      await setDoc(doc(db, 'return_alerts', alertId), newAlert);
      setDbError(null);
      if (soundEnabled) {
        playAlertChime();
      }
    } catch (e) {
      reportFirestoreError(e, OperationType.WRITE, `return_alerts/${alertId}`);
    }
  };

  const handleUpdateSecretaryPassword = async (secId: string, newPass: string) => {
    setSecretaries(prev => prev.map(s => s.id === secId ? { ...s, password: newPass, mustChangePassword: false } : s));
    try {
      await setDoc(doc(db, 'secretaries', secId), { password: newPass, mustChangePassword: false }, { merge: true });
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.UPDATE, `secretaries/${secId}`);
    }
  };

  const handleAddSecretary = async (sec: SecretariatUser) => {
    const clean = sanitizeForFirestore(sec);
    setSecretaries(prev => [...prev, clean]);
    try {
      await setDoc(doc(db, 'secretaries', clean.id), clean);
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.WRITE, `secretaries/${clean.id}`);
    }
  };

  const handleDeleteSecretary = async (secId: string) => {
    setSecretaries(prev => prev.filter(s => s.id !== secId));
    try {
      await deleteDoc(doc(db, 'secretaries', secId));
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.DELETE, `secretaries/${secId}`);
    }
  };

  const handleResetPasswordMaster = async (userId: string, newPass: string, userType: 'secretary' | 'driver') => {
    if (userType === 'secretary') {
      await handleUpdateSecretaryPassword(userId, newPass);
    }
  };

  const handleSaveLocation = async (loc: LocationItem) => {
    const cleanLoc = sanitizeForFirestore(loc);
    setLocations(prev => {
      const idx = prev.findIndex(l => l.id === cleanLoc.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = cleanLoc;
        return copy;
      }
      return [...prev, cleanLoc];
    });
    try {
      await setDoc(doc(db, 'locations', cleanLoc.id), cleanLoc);
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.WRITE, `locations/${cleanLoc.id}`);
    }
  };

  const handleDeleteLocation = async (id: string) => {
    setLocations(prev => prev.filter(l => l.id !== id));
    try {
      await deleteDoc(doc(db, 'locations', id));
      setDbError(null);
    } catch (e) {
      reportFirestoreError(e, OperationType.DELETE, `locations/${id}`);
    }
  };

  const pendingAlertsCount = returnAlerts.filter(a => a.status === 'pending').length;

  const handleLogout = () => {
    setIsAuthenticated(false);
    setAuthenticatedEntityId(undefined);
    localStorage.removeItem('inhapi_is_authenticated');
    localStorage.removeItem('inhapi_current_role');
    localStorage.removeItem('inhapi_auth_entity_id');
  };

  return (
    <div className={`min-h-screen flex flex-col font-['Inter',sans-serif] ${!isAuthenticated ? 'bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white' : 'bg-slate-100'}`}>
      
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
        onLogout={handleLogout}
      />

      {/* Main Content Portal / Auth Gate */}
      <main className="flex-1 pb-2">
        {(dbError || !isFirebaseConnected) && (
          <div className="max-w-7xl mx-auto px-4 pt-3">
            <div className="bg-red-50 border border-red-300 text-red-900 px-4 py-3 rounded-2xl text-xs flex items-start justify-between gap-3 shadow-sm">
              <div className="space-y-1">
                <p className="font-bold">⚠️ Atenção: Falha ao salvar ou sincronizar com o banco de dados (Firebase Firestore)</p>
                <p className="text-red-800">{dbError || 'Conexão com o Firestore indisponível.'}</p>
                {dbError?.toLowerCase().includes('permission') && (
                  <p className="text-[11px] text-red-700 font-semibold">
                    As regras de segurança do banco <span className="font-mono">ai-studio-6f3b050f-bfd1-46fa-b554-fafe56e5a48d</span> no projeto <span className="font-mono">crafty-nuance-mmn89</span> estão bloqueando leitura/gravação. Libere as regras no Firebase Console para salvar alterações em tempo real.
                  </p>
                )}
              </div>
              {dbError && (
                <button
                  onClick={() => setDbError(null)}
                  className="text-red-700 hover:text-red-900 font-bold px-2 py-1 rounded-lg hover:bg-red-100 shrink-0"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {!isAuthenticated ? (
          <AuthGate
            currentRole={currentRole}
            setRole={setCurrentRole}
            secretaries={secretaries}
            activeSecretaryId={activeSecretaryId}
            setActiveSecretaryId={setActiveSecretaryId}
            drivers={drivers}
            patients={patients}
            maintenancePassword={maintenancePass}
            mustChangeMaintenancePassword={mustChangeMaintenancePass}
            onLoginSuccess={(role, entityId) => {
              setCurrentRole(role);
              setIsAuthenticated(true);
              localStorage.setItem('inhapi_current_role', role);
              localStorage.setItem('inhapi_is_authenticated', 'true');
              if (entityId) {
                setAuthenticatedEntityId(entityId);
                localStorage.setItem('inhapi_auth_entity_id', entityId);
              } else {
                setAuthenticatedEntityId(undefined);
                localStorage.removeItem('inhapi_auth_entity_id');
              }
              if (role === 'secretary' && entityId) setActiveSecretaryId(entityId);
            }}
            onUpdateSecretaryPassword={handleUpdateSecretaryPassword}
          />
        ) : (
          <>
            <div className="max-w-7xl mx-auto px-4 pt-4 flex flex-wrap items-center justify-end gap-2.5">
              {currentRole === 'driver' && (
                <button
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('inhapi_driver_goto_trips'));
                  }}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <span>⬅️ Voltar para Fila de Viagens</span>
                </button>
              )}
              <button
                onClick={() => setIsAuthenticated(false)}
                className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2"
              >
                <span>🔐 Sair / Trocar Perfil</span>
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
                onLogout={handleLogout}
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
      <footer className={`py-4 text-xs text-center ${!isAuthenticated ? 'bg-transparent text-blue-200/80 border-t border-blue-900/50' : 'bg-slate-900 text-slate-400 py-6 border-t border-slate-800'}`}>
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className={`font-semibold ${!isAuthenticated ? 'text-white' : 'text-slate-300'}`}>Secretaria Municipal de Saúde • Prefeitura de Inhapi - AL</p>
          <p>Sistema de Transporte Fora de Domicílio (TFD) • Sincronização em Tempo Real via Firebase</p>
        </div>
      </footer>

      <OfflineIndicator />

    </div>
  );
}
