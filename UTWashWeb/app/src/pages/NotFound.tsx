import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";

const NotFound = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Page Not Found</CardTitle>
          <CardDescription>
            The page you're looking for doesn't exist.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-muted-foreground">
            <a href="/" className="text-primary hover:underline">
              Return to Dashboard
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotFound;
