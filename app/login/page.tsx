"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
}


type Role = "student" | "teacher" | "admin";


export default function LoginPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: false });
  const [user_id, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>("student"); // Default selected role
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);


  if (isChecking) return null;


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);


    try {
      // Include the selected role in the request body if your backend expects it
      const data = await apiClient<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ user_id, password, role }),
      });


      setTokens(data.accessToken, data.refreshToken, role, user_id);
      router.push(CONFIG.ROUTES.DASHBOARD);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background gap-6">
      <div className="text-center space-y-1">
        <h1 className="text-5xl font-bold tracking-tight">School Management System</h1>
      </div>

      <Card className="w-full max-w-md border-4 border-green-500">
        <CardHeader>
          <CardTitle className="text-2xl text-center font-bold">Login</CardTitle>
          <CardDescription className="text-1x1 text-center">Select and enter your Profile Credentials.</CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/50 rounded-md border border-red-200 dark:border-red-900">
                {error}
              </div>
            )}


            {/* Role Selection Buttons */}
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                {(["student", "teacher", "admin"] as Role[]).map((r) => {

                  let Color = "bg-primary text-primary-foreground capitalize";
                   if (r === "student") Color = "bg-green-600 hover:bg-green-700 text-white capitalize";
                   if (r === "teacher") Color = "bg-green-600 hover:bg-green-700 text-white capitalize";
                   if (r === "admin") Color = "bg-green-600 hover:bg-green-700 text-white capitalize"

                  return(
                  <Button
                    key={r}
                    type="button"
                    className={role === r ? Color : "bg-secondary text-secondary-foreground hover:bg-secondary/80 capitalize"}
                    onClick={() => setRole(r)}
                  >
                    {r}
                  </Button>
                  );
                })}
              </div>
            </div>


            <div className="space-y-2">
              <Label htmlFor="user_id">User ID or Name</Label>
              <Input
                id="user_id"
                type="text"
                placeholder="e.g. 00-0000 / 00-00000"                
                value={user_id}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-sm font-medium focus:outline-none"
                  > {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 mt-4">
            <Button type="submit" className="w-full bg-green-600 hover:bg-yellow-500 text-white" disabled={loading}>
              {loading ? "Logging in..." : `Login as ${role}`
              }
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}