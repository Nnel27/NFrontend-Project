"use client";

import { clearTokens, getUserCode, getUserRole, UserRole} from "@/lib/auth";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, GraduationCap, LogOut, Pencil, Plus, RefreshCw, Trash2, UserCheck, X,} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface Student{
  stud_id?: number;
  student_ID_no: string;
  student_name: string;
  student_address: string;
  student_contact_no: string;
  student_school_level: string;
  student_year_level: string;
  student_course: string;
  student_section: string;
  student_enroll_status: string;
  created_at?: string;
}

interface Teacher {
  teacher_id?: number;
  teacher_ID_no: string;
  teacher_name: string;
  teacher_contact_no: string;
  teacher_subject: string;
  teacher_department: string;
  teacher_emp_status: string;
  created_at?: string;
}

const EMPTY_STUDENT: Student = {
  student_ID_no: "",
  student_name: "",
  student_address: "",
  student_contact_no: "",
  student_school_level: "College",
  student_year_level: "",
  student_course: "",
  student_section: "",
  student_enroll_status: "Enrolled",
};

const EMPTY_TEACHER: Teacher = {
  teacher_ID_no: "",
  teacher_name: "",
  teacher_contact_no: "",
  teacher_subject: "",
  teacher_department: "",
  teacher_emp_status: "Full-Time",
};

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const [role, setRole] = useState<UserRole | null>(null);
  const [userCode, setUserCode] = useState<string | null>(null);

  // Data states (FOR STUDENT & TEACHER)
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [myStudentProfile, setMyStudentProfile] = useState<Student | null>(null);
  const [myTeacherProfile, setMyTeacherProfile] = useState<Teacher | null>(null);

  // Detail modal/card state (FOR STUDENT & TEACHER)
  const [viewedStudent, setViewedStudent] = useState<Student | null>(null);
  const [viewedTeacher, setViewedTeacher] = useState<Teacher | null>(null);

  // Admin form states
  const [activeTab, setActiveTab] = useState<"students" | "teachers">("students");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [studentForm, setStudentForm] = useState<Student>(EMPTY_STUDENT);
  const [teacherForm, setTeacherForm] = useState<Teacher>(EMPTY_TEACHER);

  const [accountPassword, setAccountPassword] = useState("");
  const [showAccountPassword, setShowAccountPassword] = useState(false);
  const [originalUserId, setOriginalUserId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isAdmin = role === "admin";
  const isTeacher = role === "teacher";
  const isStudent = role === "student";

  useEffect(() => {
    if (!isChecking) {
      setRole(getUserRole());
      setUserCode(getUserCode());
    }
  }, [isChecking]);

const fetchAllData = useCallback(async () => {
    const activeRole = getUserRole();
    const activeCode = getUserCode();
    if (!activeRole) return;

    setLoading(true);
    setError("");

    try {
      if (activeRole === "student") {
        // Calls GET /student/me using the JWT token
        const mine = await apiClient<Student>(
          `${CONFIG.ENDPOINTS.STUDENTS}/me`,
          {
            method: "GET",
            requiresAuth: true,
          }
        );
        setMyStudentProfile(mine || null);
      } else if (activeRole === "teacher") {
        // 1. Fetch students list
        const allStudents = await apiClient<Student[]>(CONFIG.ENDPOINTS.STUDENTS, {
          method: "GET",
          requiresAuth: true,
        });
        setStudents(Array.isArray(allStudents) ? allStudents : []);



        // 2. Fetch only this teacher's own profile (not the full /teacher list)
        if (activeCode) {
          try {
          const mine = await apiClient<Teacher>(
            `${CONFIG.ENDPOINTS.TEACHERS}/me`,
            {
              method: "GET",
              requiresAuth: true,
            }
          );
          setMyTeacherProfile(mine || null);
        } catch { setMyTeacherProfile(null); }
        }
        
      } else if (activeRole === "admin") {
        const [allStudents, allTeachers] = await Promise.all([
          apiClient<Student[]>(CONFIG.ENDPOINTS.STUDENTS, {
            method: "GET",
            requiresAuth: true,
          }),
          apiClient<Teacher[]>(CONFIG.ENDPOINTS.TEACHERS, {
            method: "GET",
            requiresAuth: true,
          }),
        ]);
        setStudents(Array.isArray(allStudents) ? allStudents : []);
        setTeachers(Array.isArray(allTeachers) ? allTeachers : []);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isChecking) {
      fetchAllData();
    }
  }, [isChecking, fetchAllData]);



const openCreateForm = () => {
    if (!isAdmin) return;
    setEditingId(null);
    setOriginalUserId(null);
    setAccountPassword("");
    setShowAccountPassword(false);
    setStudentForm(EMPTY_STUDENT);
    setTeacherForm(EMPTY_TEACHER);
    setViewedStudent(null);
    setViewedTeacher(null);
    setError("");
    setSuccess("");
    setIsFormOpen(true);
  };

  const openEditStudent = (student: Student) => {
    if (!isAdmin) return;
    setActiveTab("students");
    setEditingId(student.stud_id ?? student.student_ID_no);
    setOriginalUserId(student.student_ID_no);
    setAccountPassword("");
    setShowAccountPassword(false);
    setStudentForm({ ...student });
    setViewedStudent(null);
    setError("");
    setSuccess("");
    setIsFormOpen(true);
  };

  const openEditTeacher = (teacher: Teacher) => {
    if (!isAdmin) return;
    setActiveTab("teachers");
    setEditingId(teacher.teacher_id ?? teacher.teacher_ID_no);
    setOriginalUserId(teacher.teacher_ID_no);
    setAccountPassword("");
    setShowAccountPassword(false);
    setTeacherForm({ ...teacher });
    setViewedTeacher(null);
    setError("");
    setSuccess("");
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setOriginalUserId(null);
    setAccountPassword("");
    setShowAccountPassword(false);
    setStudentForm(EMPTY_STUDENT);
    setTeacherForm(EMPTY_TEACHER);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    const isCreating = editingId === null;
    const targetRole: UserRole =
      activeTab === "students" ? "student" : "teacher";
    const unifiedId =
      activeTab === "students"
        ? studentForm.student_ID_no.trim()
        : teacherForm.teacher_ID_no.trim();

    if (isCreating && !accountPassword.trim()) {
      setError("Password is required when creating a new account.");
      setSubmitting(false);
      return;
    }

    try {
      if (isCreating) {
        // 1. Create the login account in `users` first (satisfies foreign key)
        await apiClient(CONFIG.ENDPOINTS.USERS, {
          method: "POST",
          requiresAuth: true,
          body: JSON.stringify({
            user_id: unifiedId,
            password: accountPassword,
            role: targetRole,
          }),
        });

        // 2. Create the linked Student or Teacher profile
        if (activeTab === "students") {
          const { stud_id, created_at, ...payload } = studentForm;
          await apiClient(CONFIG.ENDPOINTS.STUDENTS, {
            method: "POST",
            requiresAuth: true,
            body: JSON.stringify({ ...payload, student_ID_no: unifiedId }),
          });
          setSuccess(`Student account & profile (${unifiedId}) created.`);
        } else {
          const { teacher_id, created_at, ...payload } = teacherForm;
          await apiClient(CONFIG.ENDPOINTS.TEACHERS, {
            method: "POST",
            requiresAuth: true,
            body: JSON.stringify({ ...payload, teacher_ID_no: unifiedId }),
          });
          setSuccess(`Teacher account & profile (${unifiedId}) created.`);
        }
      } else {
        // EDITING EXISTING RECORD
        // 1. Update `users` if password was entered or user_id changed
        if (
          accountPassword.trim() ||
          (originalUserId && originalUserId !== unifiedId)
        ) {
          const userUpdatePayload: Record<string, string> = {
            user_id: unifiedId,
            role: targetRole,
          };
          if (accountPassword.trim()) {
            userUpdatePayload.password = accountPassword;
          }

          await apiClient(
            `${CONFIG.ENDPOINTS.USERS}/${originalUserId || unifiedId}`,
            {
              method: "PUT",
              requiresAuth: true,
              body: JSON.stringify(userUpdatePayload),
            }
          );
        }

        // 2. Update the Student or Teacher profile
        if (activeTab === "students") {
          const { stud_id, created_at, ...payload } = studentForm;
          await apiClient(`${CONFIG.ENDPOINTS.STUDENTS}/${editingId}`, {
            method: "PUT",
            requiresAuth: true,
            body: JSON.stringify({ ...payload, student_ID_no: unifiedId }),
          });
          setSuccess(`Student (${unifiedId}) updated.`);
        } else {
          const { teacher_id, created_at, ...payload } = teacherForm;
          await apiClient(`${CONFIG.ENDPOINTS.TEACHERS}/${editingId}`, {
            method: "PUT",
            requiresAuth: true,
            body: JSON.stringify({ ...payload, teacher_ID_no: unifiedId }),
          });
          setSuccess(`Teacher (${unifiedId}) updated.`);
        }
      }

      closeForm();
      await fetchAllData();
    } catch (err: any) {
      setError(err.message || "Failed to save account and profile.");
    } finally {
      setSubmitting(false);
    }
  };

const handleDeleteStudent = async (student: Student) => {
    if (!isAdmin) return;
    const idToDelete = student.stud_id ?? student.student_ID_no;
    if (!window.confirm(`Delete student ${student.student_name}?`)) return;

    setError("");
    setSuccess("");
    try {
      await apiClient(`${CONFIG.ENDPOINTS.STUDENTS}/${idToDelete}`, {
        method: "DELETE",
        requiresAuth: true,
      });
      if (viewedStudent?.student_ID_no === student.student_ID_no) {
        setViewedStudent(null);
      }
      setSuccess(`Student ${student.student_name} deleted.`);
      await fetchAllData();
    } catch (err: any) {
      setError(err.message || "Failed to delete student.");
    }
  };

const handleDeleteTeacher = async (teacher: Teacher) => {
    if (!isAdmin) return;
    const idToDelete = teacher.teacher_id ?? teacher.teacher_ID_no;
    if (!window.confirm(`Delete teacher ${teacher.teacher_name}?`)) return;

    setError("");
    setSuccess("");
    try {
      await apiClient(`${CONFIG.ENDPOINTS.TEACHERS}/${idToDelete}`, {
        method: "DELETE",
        requiresAuth: true,
      });
      if (viewedTeacher?.teacher_ID_no === teacher.teacher_ID_no) {
        setViewedTeacher(null);
      }
      setSuccess(`Teacher ${teacher.teacher_name} deleted.`);
      await fetchAllData();
    } catch (err: any) {
      setError(err.message || "Failed to delete teacher.");
    }
  };

  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">Verifying session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8 bg-background">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Navbar */}
        <header className="flex justify-between items-center border-b pb-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                School Records Dashboard
              </h1>
              {role && (
                <span className="px-2.5 py-0.5 text-xs font-semibold uppercase rounded-full bg-green-600 text-white">
                  {role}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {userCode ? `Logged in as ${userCode}` : "School Management System"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={fetchAllData} disabled={loading}>
              <RefreshCw
                className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button variant="destructive" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </header>

        {/* Notifications */}
        {error && (
          <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-950/50 rounded-md border border-red-200 dark:border-red-900">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 text-sm text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 rounded-md border border-emerald-200 dark:border-emerald-900">
            {success}
          </div>
        )}

        {/* 1. STUDENT OWN INFORMATION CARD (Top of Dashboard) */}
        {isStudent && (
          <Card className="border-2 border-green-600/40">
            <CardHeader>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-green-600" />
                <CardTitle>My Student Information</CardTitle>
              </div>
              <CardDescription>
                Your personal academic profile stored in the system
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-muted-foreground">
                  Loading your profile...
                </p>
              ) : !myStudentProfile ? (
                <p className="text-sm text-muted-foreground">
                  No student profile found for ID{" "}
                  <span className="font-semibold">{userCode}</span>.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground block">Student ID</span>
                    <span className="font-semibold text-base">
                      {myStudentProfile.student_ID_no}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Full Name</span>
                    <span className="font-semibold text-base">
                      {myStudentProfile.student_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Status</span>
                    <span className="font-semibold">
                      {myStudentProfile.student_enroll_status}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Course</span>
                    <span className="font-medium">
                      {myStudentProfile.student_course}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">
                      Year &amp; Section
                    </span>
                    <span className="font-medium">
                      {myStudentProfile.student_year_level} —{" "}
                      {myStudentProfile.student_section}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">
                      School Level
                    </span>
                    <span className="font-medium">
                      {myStudentProfile.student_school_level}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Contact No.</span>
                    <span className="font-medium">
                      {myStudentProfile.student_contact_no}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground block">Address</span>
                    <span className="font-medium">
                      {myStudentProfile.student_address}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* 2. TEACHER OWN INFORMATION CARD (Top of Dashboard) */}
        {isTeacher && (
          <Card className="border-2 border-green-600/40">
            <CardHeader>
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-green-600" />
                <CardTitle>My Teacher Information</CardTitle>
              </div>
              <CardDescription>
                Your faculty profile stored in the system
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-muted-foreground">
                  Loading your profile...
                </p>
              ) : !myTeacherProfile ? (
                <p className="text-sm text-muted-foreground">
                  No teacher profile found for ID{" "}
                  <span className="font-semibold">{userCode}</span>.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground block">Teacher ID</span>
                    <span className="font-semibold text-base">
                      {myTeacherProfile.teacher_ID_no}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Full Name</span>
                    <span className="font-semibold text-base">
                      {myTeacherProfile.teacher_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">
                      Employment Status
                    </span>
                    <span className="font-semibold">
                      {myTeacherProfile.teacher_emp_status}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Subject</span>
                    <span className="font-medium">
                      {myTeacherProfile.teacher_subject}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Department</span>
                    <span className="font-medium">
                      {myTeacherProfile.teacher_department}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Contact No.</span>
                    <span className="font-medium">
                      {myTeacherProfile.teacher_contact_no}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* 3. ADMIN TABS & CREATE BUTTON */}
        {isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-2">
              <Button
                variant={activeTab === "students" ? "default" : "outline"}
                onClick={() => {
                  setActiveTab("students");
                  closeForm();
                }}
              >
                Students ({students.length})
              </Button>
              <Button
                variant={activeTab === "teachers" ? "default" : "outline"}
                onClick={() => {
                  setActiveTab("teachers");
                  closeForm();
                }}
              >
                Teachers ({teachers.length})
              </Button>
            </div>
            <Button onClick={openCreateForm}>
              <Plus className="w-4 h-4 mr-2" />
              Add {activeTab === "students" ? "Student" : "Teacher"}
            </Button>
          </div>
        )}

        {/* 4. ADMIN CREATE / EDIT FORM CARD */}
        {isAdmin && isFormOpen && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle>
                  {editingId !== null ? "Update" : "Create"}{" "}
                  {activeTab === "students" ? "Student" : "Teacher"}
                </CardTitle>
                <CardDescription>
                  Note: ID No. must match an existing user_id in the users table.
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={closeForm}>
                <X className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {activeTab === "students" ? (
                <form onSubmit={handleSave} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Student ID No.</Label>
                      <Input
                        placeholder="e.g. 03-00001"
                        value={studentForm.student_ID_no}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_ID_no: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>
                        {editingId !== null
                          ? "New Password (optional)"
                          : "Account Password"}
                      </Label>
                      <div className="relative">
                        <Input
                          type={showAccountPassword ? "text" : "password"}
                          placeholder={
                            editingId !== null
                              ? "Leave blank to keep current"
                              : "Enter login password"
                          }
                          value={accountPassword}
                          onChange={(e) => setAccountPassword(e.target.value)}
                          required={editingId === null}
                          className="pr-14"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowAccountPassword(!showAccountPassword)
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          {showAccountPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input
                        placeholder="e.g. Juan Dela Cruz"
                        value={studentForm.student_name}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_name: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Contact No. (max 10 chars)</Label>
                      <Input
                        maxLength={10}
                        placeholder="e.g. 981276345"
                        value={studentForm.student_contact_no}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_contact_no: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Address</Label>
                      <Input
                        placeholder="e.g. San Felipe, Naga City"
                        value={studentForm.student_address}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_address: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>School Level</Label>
                      <Input
                        placeholder="e.g. College"
                        value={studentForm.student_school_level}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_school_level: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Course</Label>
                      <Input
                        placeholder="e.g. BS in Computer Science"
                        value={studentForm.student_course}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_course: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Year Level</Label>
                      <Input
                        placeholder="e.g. 1st Year"
                        value={studentForm.student_year_level}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_year_level: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Section</Label>
                      <Input
                        maxLength={10}
                        placeholder="e.g. BSCS-1B"
                        value={studentForm.student_section}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_section: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Enrollment Status</Label>
                      <Input
                        placeholder="e.g. Enrolled / Irregular"
                        value={studentForm.student_enroll_status}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            student_enroll_status: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={closeForm}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? "Saving..." : "Save Student"}
                    </Button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSave} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Teacher ID No.</Label>
                      <Input
                        placeholder="e.g. 02-0001"
                        value={teacherForm.teacher_ID_no}
                        onChange={(e) =>
                          setTeacherForm({
                            ...teacherForm,
                            teacher_ID_no: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>
                        {editingId !== null
                          ? "New Password (optional)"
                          : "Account Password"}
                      </Label>
                      <div className="relative">
                        <Input
                          type={showAccountPassword ? "text" : "password"}
                          placeholder={
                            editingId !== null
                              ? "Leave blank to keep current"
                              : "Enter login password"
                          }
                          value={accountPassword}
                          onChange={(e) => setAccountPassword(e.target.value)}
                          required={editingId === null}
                          className="pr-14"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowAccountPassword(!showAccountPassword)
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          {showAccountPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input
                        placeholder="e.g. Juan Dela Cruz"
                        value={teacherForm.teacher_name}
                        onChange={(e) =>
                          setTeacherForm({
                            ...teacherForm,
                            teacher_name: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Contact No. (max 10 chars)</Label>
                      <Input
                        maxLength={10}
                        placeholder="e.g. 987543216"
                        value={teacherForm.teacher_contact_no}
                        onChange={(e) =>
                          setTeacherForm({
                            ...teacherForm,
                            teacher_contact_no: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Subject</Label>
                      <Input
                        placeholder="e.g. Information Management"
                        value={teacherForm.teacher_subject}
                        onChange={(e) =>
                          setTeacherForm({
                            ...teacherForm,
                            teacher_subject: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Department</Label>
                      <Input
                        placeholder="e.g. College of Computer Studies"
                        value={teacherForm.teacher_department}
                        onChange={(e) =>
                          setTeacherForm({
                            ...teacherForm,
                            teacher_department: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Employment Status</Label>
                      <Input
                        placeholder="e.g. Full-Time"
                        value={teacherForm.teacher_emp_status}
                        onChange={(e) =>
                          setTeacherForm({
                            ...teacherForm,
                            teacher_emp_status: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={closeForm}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? "Saving..." : "Save Teacher"}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        )}

        {/* 5. FULL DETAILS POPUP CARD (When clicking "View") */}
        {viewedStudent && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle>
                  Student Details — {viewedStudent.student_name}
                </CardTitle>
                <CardDescription>{viewedStudent.student_ID_no}</CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setViewedStudent(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground block">Course</span>
                <span className="font-medium">{viewedStudent.student_course}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">
                  Year &amp; Section
                </span>
                <span className="font-medium">
                  {viewedStudent.student_year_level} ({viewedStudent.student_section})
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Status</span>
                <span className="font-medium">
                  {viewedStudent.student_enroll_status}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Contact</span>
                <span className="font-medium">
                  {viewedStudent.student_contact_no}
                </span>
              </div>
              <div className="col-span-2 md:col-span-4">
                <span className="text-muted-foreground block">Address</span>
                <span className="font-medium">{viewedStudent.student_address}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {viewedTeacher && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle>
                  Teacher Details — {viewedTeacher.teacher_name}
                </CardTitle>
                <CardDescription>{viewedTeacher.teacher_ID_no}</CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setViewedTeacher(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground block">Subject</span>
                <span className="font-medium">{viewedTeacher.teacher_subject}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Department</span>
                <span className="font-medium">
                  {viewedTeacher.teacher_department}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Status</span>
                <span className="font-medium">
                  {viewedTeacher.teacher_emp_status}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Contact</span>
                <span className="font-medium">
                  {viewedTeacher.teacher_contact_no}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 6. STUDENTS LIST TABLE (Shown to Teacher & Admin) */}
        {(isTeacher || (isAdmin && activeTab === "students")) && (
          <Card>
            <CardHeader>
              <CardTitle>Students List</CardTitle>
              <CardDescription>
                {isTeacher
                  ? "Read-only directory of enrolled students"
                  : "Manage all student records"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Course</TableHead>
                      <TableHead>Year &amp; Section</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="h-24 text-center text-muted-foreground"
                        >
                          Loading students...
                        </TableCell>
                      </TableRow>
                    ) : students.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="h-24 text-center text-muted-foreground"
                        >
                          No student records found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      students.map((stu) => (
                        <TableRow key={stu.student_ID_no}>
                          <TableCell className="font-medium">
                            {stu.student_ID_no}
                          </TableCell>
                          <TableCell>{stu.student_name}</TableCell>
                          <TableCell>{stu.student_course}</TableCell>
                          <TableCell>
                            {stu.student_year_level} — {stu.student_section}
                          </TableCell>
                          <TableCell>{stu.student_enroll_status}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setViewedTeacher(null);
                                  setViewedStudent(stu);
                                }}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Button>
                              {isAdmin && (
                                <>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => openEditStudent(stu)}
                                  >
                                    <Pencil className="w-4 h-4 mr-1" />
                                    Edit
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleDeleteStudent(stu)}
                                  >
                                    <Trash2 className="w-4 h-4 mr-1" />
                                    Delete
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 7. TEACHERS LIST TABLE (Shown to Admin Only) */}
        {isAdmin && activeTab === "teachers" && (
          <Card>
            <CardHeader>
              <CardTitle>Teachers List</CardTitle>
              <CardDescription>Manage all faculty records</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Teacher ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="h-24 text-center text-muted-foreground"
                        >
                          Loading teachers...
                        </TableCell>
                      </TableRow>
                    ) : teachers.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="h-24 text-center text-muted-foreground"
                        >
                          No teacher records found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      teachers.map((tch) => (
                        <TableRow key={tch.teacher_ID_no}>
                          <TableCell className="font-medium">
                            {tch.teacher_ID_no}
                          </TableCell>
                          <TableCell>{tch.teacher_name}</TableCell>
                          <TableCell>{tch.teacher_subject}</TableCell>
                          <TableCell>{tch.teacher_department}</TableCell>
                          <TableCell>{tch.teacher_emp_status}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setViewedStudent(null);
                                  setViewedTeacher(tch);
                                }}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => openEditTeacher(tch)}
                              >
                                <Pencil className="w-4 h-4 mr-1" />
                                Edit
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDeleteTeacher(tch)}
                              >
                                <Trash2 className="w-4 h-4 mr-1" />
                                Delete
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}