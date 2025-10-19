import { get, ref, set, onValue, update, push } from "firebase/database";
import { database } from "./firebase";

export type MachineStatus = 'available' | 'in-use' | 'finished' | 'out-of-order' | 'reserved';

export interface Machine {
  id: string;
  name: string;
  type: 'washer' | 'dryer';
  status: MachineStatus;
  user?: string | null;
  cycleEnd?: number | null;
  cycleDuration: number;
  reservationTime?: number | null;
}

export interface LaundryRoom {
  id: string;
  name: string;
  machines: Machine[];
}

const createMachines = () => ([
  { id: 'washer-1', name: 'Washer 1', type: 'washer', status: 'available', cycleDuration: 30 * 60 * 1000 },
  { id: 'washer-2', name: 'Washer 2', type: 'washer', status: 'available', cycleDuration: 30 * 60 * 1000 },
  { id: 'washer-3', name: 'Washer 3', type: 'washer', status: 'available', cycleDuration: 30 * 60 * 1000 },
  { id: 'washer-4', name: 'Washer 4', type: 'washer', status: 'available', cycleDuration: 30 * 60 * 1000 },
  { id: 'dryer-1', name: 'Dryer 1', type: 'dryer', status: 'available', cycleDuration: 60 * 60 * 1000 },
  { id: 'dryer-2', name: 'Dryer 2', type: 'dryer', status: 'available', cycleDuration: 60 * 60 * 1000 },
  { id: 'dryer-3', name: 'Dryer 3', type: 'dryer', status: 'available', cycleDuration: 60 * 60 * 1000 },
  { id: 'dryer-4', name: 'Dryer 4', type: 'dryer', status: 'available', cycleDuration: 60 * 60 * 1000 },
].map(m => ({...m, id: `${Math.random().toString(36).substring(7)}-${m.id}`})));


const halls = [
    { id: 'andrews', name: 'Andrews' },
    { id: 'blanton', name: 'Blanton' },
    { id: 'carothers', name: 'Carothers' },
    { id: 'creekside', name: 'Creekside' },
    { id: 'duren', name: 'Duren' },
    { id: 'jester_east', name: 'Jester East' },
    { id: 'kinsolving', name: 'Kinsolving' },
    { id: 'littlefield', name: 'Littlefield' },
    { id: 'moore_hill', name: 'Moore-Hill' },
    { id: 'prather', name: 'Prather' },
    { id: 'roberts', name: 'Roberts' },
    { id: 'san_jacinto', name: 'San Jacinto' },
];

// Initial data to seed the database
const initialLaundryRooms: LaundryRoom[] = halls.map(hall => ({
    ...hall,
    machines: createMachines(),
}));

// Add Jester West floors
for (let i = 1; i <= 14; i++) {
    initialLaundryRooms.push({
        id: `jester_west_${i}`,
        name: `Jester West - Floor ${i}`,
        machines: createMachines(),
    });
}


// Function to seed the database with initial data
export const seedDatabase = async () => {
  try {
    for (let i = 0; i < initialLaundryRooms.length; i++) {
        const room = initialLaundryRooms[i];
        const machinesWithUniqueIds = room.machines.map(m => ({...m, id: `${room.id}-${m.type}-${m.name.split(' ')[1]}`}));
        await set(ref(database, `laundryRooms/${i}`), {...room, machines: machinesWithUniqueIds});
    }
    const historyRef = ref(database, 'laundryUsageHistory');
    await set(historyRef, null);
    console.log('Database seeded successfully!');
    alert('Database has been seeded with initial data!');
  } catch (error) {
    console.error("Error seeding database: ", error);
    alert('Error seeding database. Check the console for details.');
  }
};

// Function to get all laundry rooms and listen for real-time updates
export const getLaundryRooms = (callback: (rooms: LaundryRoom[]) => void) => {
  const roomsRef = ref(database, 'laundryRooms');
  onValue(roomsRef, (snapshot) => {
    const data = snapshot.val();
    const roomsArray = data ? Object.values(data) as LaundryRoom[] : [];
    callback(roomsArray);
  });
};

// Function to update the status of a specific machine in the database
export const updateMachineStatusInDB = async (laundryRoomId: string, machineId: string, newStatus: MachineStatus, userId: string | null, cycleDuration?: number) => {
  const roomsRef = ref(database, 'laundryRooms');
  const snapshot = await get(roomsRef);
  const laundryRooms: LaundryRoom[] = snapshot.val();

  if (!laundryRooms) return;

  const roomIndex = laundryRooms.findIndex(room => room.id === laundryRoomId);
  if (roomIndex === -1) {
      console.error(`Laundry room with id ${laundryRoomId} not found.`);
      return;
  }

  const machineIndex = laundryRooms[roomIndex].machines.findIndex(machine => machine.id === machineId);
  if (machineIndex === -1) {
      console.error(`Machine with id ${machineId} not found in room ${laundryRoomId}.`);
      return;
  }

  const machineRef = ref(database, `laundryRooms/${roomIndex}/machines/${machineIndex}`);
  
  const updates: Partial<Machine> = { status: newStatus };

  switch (newStatus) {
    case 'in-use':
      updates.user = userId; 
      updates.cycleEnd = Date.now() + (cycleDuration || 30 * 60 * 1000); // use provided duration or default
      updates.reservationTime = null; // Clear reservation time when cycle starts
      break;
    case 'reserved':
      updates.user = userId;
      updates.cycleEnd = null;
      updates.reservationTime = Date.now();
      break;
    case 'available':
      updates.user = null;
      updates.cycleEnd = null;
      updates.reservationTime = null;
      break;
    case 'finished':
      // Keep user to know who finished, but clear cycle and reservation
      updates.cycleEnd = null;
      updates.reservationTime = null;
      break;
    case 'out-of-order':
      updates.user = null;
      updates.cycleEnd = null;
      updates.reservationTime = null;
      break;
  }

  await update(machineRef, updates);

  // Log the usage event if a machine starts a cycle
  if (newStatus === 'in-use') {
    const historyRef = ref(database, 'laundryUsageHistory');
    const newEvent = {
        laundryRoomId,
        machineId,
        timestamp: new Date().toISOString(),
        userId: userId,
    };
    await push(historyRef, newEvent);
  }
};
