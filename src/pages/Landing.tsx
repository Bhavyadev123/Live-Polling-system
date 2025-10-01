import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles } from "lucide-react";

const Landing = () => {
  const [selectedRole, setSelectedRole] = useState<"student" | "teacher" | null>(null);
  const navigate = useNavigate();

  const handleContinue = () => {
    if (selectedRole === "teacher") {
      navigate("/teacher");
    } else if (selectedRole === "student") {
      navigate("/student");
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl p-8 md:p-12 space-y-8 animate-fade-in">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Interval Poll</span>
          </div>
        </div>

        <div className="text-center space-y-3">
          <h1 className="text-4xl font-bold text-foreground">
            Welcome to the Live Polling System
          </h1>
          <p className="text-muted-foreground">
            Please select the role that best describes you to begin using the live polling system
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card
            className={`p-6 cursor-pointer transition-all border-2 hover:border-primary/50 ${
              selectedRole === "student" ? "border-primary bg-primary/5" : "border-border"
            }`}
            onClick={() => setSelectedRole("student")}
          >
            <h3 className="text-xl font-semibold mb-2">I'm a Student</h3>
            <p className="text-sm text-muted-foreground">
              Lorem Ipsum is simply dummy text of the printing and typesetting industry.
            </p>
          </Card>

          <Card
            className={`p-6 cursor-pointer transition-all border-2 hover:border-primary/50 ${
              selectedRole === "teacher" ? "border-primary bg-primary/5" : "border-border"
            }`}
            onClick={() => setSelectedRole("teacher")}
          >
            <h3 className="text-xl font-semibold mb-2">I'm a Teacher</h3>
            <p className="text-sm text-muted-foreground">
              Submit answers and view live poll results in real-time.
            </p>
          </Card>
        </div>

        <div className="flex justify-center">
          <Button
            size="lg"
            className="px-12"
            disabled={!selectedRole}
            onClick={handleContinue}
          >
            Continue
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default Landing;
