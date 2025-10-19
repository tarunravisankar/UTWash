import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { toast } from "sonner";
import { LogOut, Waves, WashingMachine, Wind, Clock, TrendingUp } from "lucide-react";
import MachineCard from "../components/MachineCard";

interface Machine {
  id: string;
  machine_number: number;
  type: "washer" | "dryer";
  status: "available" | "in-use" | "reserved" | "out-of-order";
  current_user_id: string | null;
  cycle_end_time: string | null;
  room_id: string;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [machines, setMachines] = useState<Machine[]>([]);

  useEffect(() => {
    fetchMachines();
  }, []);

  const fetchMachines = async () => {
    try {
      const snapshot = await getDocs(collection(db, "machines"));
      const machinesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Machine[];
      setMachines(machinesData);
    } catch (error: any) {
      toast.error("Failed to fetch machines");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/");
    } catch (error) {
      toast.error("Logout failed");
    }
  };

  const washers = machines.filter((m) => m.type === "washer");
  const dryers = machines.filter((m) => m.type === "dryer");
  const availableWashers = washers.filter((m) => m.status === "available").length;
  const availableDryers = dryers.filter((m) => m.status === "available").length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary p-2">
              <Waves className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">
                UT Wash
              </h1>
              <p className="text-xs text-muted-foreground">Jester East</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Washers Available</CardTitle>
              <WashingMachine className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{availableWashers}/{washers.length}</div>
              <p className="text-xs text-muted-foreground">
                {availableWashers > 0 ? "Ready to use" : "All in use"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dryers Available</CardTitle>
              <Wind className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{availableDryers}/{dryers.length}</div>
              <p className="text-xs text-muted-foreground">
                {availableDryers > 0 ? "Ready to use" : "All in use"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Wait Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12 min</div>
              <p className="text-xs text-muted-foreground">Based on current usage</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="washers" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="washers">Washers ({availableWashers} free)</TabsTrigger>
            <TabsTrigger value="dryers">Dryers ({availableDryers} free)</TabsTrigger>
            <TabsTrigger value="insights">
              <TrendingUp className="h-4 w-4 mr-2" />
              Insights
            </TabsTrigger>
          </TabsList>

          <TabsContent value="washers" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {washers.map((machine) => (
                  <MachineCard key={machine.id} machine={machine} userId={user?.uid} />
                ))}
            </div>
          </TabsContent>

          <TabsContent value="dryers" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {dryers.map((machine) => (
                  <MachineCard key={machine.id} machine={machine} userId={user?.uid} />
                ))}
            </div>
          </TabsContent>

          <TabsContent value="insights">
            <Card>
              <CardHeader>
                <CardTitle>Usage Insights</CardTitle>
                <CardDescription>Analytics and predictions for laundry usage</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Insights panel coming soon...</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;