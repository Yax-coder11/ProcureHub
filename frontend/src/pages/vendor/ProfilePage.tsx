import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Building2,
  User,
  MapPin,
  CreditCard,
  FileText,
  CheckCircle2,
  Shield,
  Bell,
  RefreshCw,
  Edit2,
  Save,
  Download,
  Upload,
  Trash2,
  Eye,
  Key,
  ShieldCheck,
  AlertCircle,
  Phone,
  Mail,
  Landmark,
  Check,
  Clock,
  ExternalLink,
  ChevronRight,
  Loader2,
  Sun,
  Moon
} from 'lucide-react';

import { useToast } from '../../components/ui/toast';
import { Button } from '../../components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Dialog } from '../../components/ui/dialog';
import { Skeleton } from '../../components/ui/skeleton';
import { vendorProfileService, VendorProfile } from '../../services/vendorProfileService';

// --- ZOD VALIDATION SCHEMAS ---

const companySchema = z.object({
  companyName: z.string().min(2, 'Company Name must be at least 2 characters'),
  legalBusinessName: z.string().min(2, 'Legal Business Name must be at least 2 characters'),
  vendorId: z.string(),
  businessType: z.string().min(2, 'Business Type is required'),
  gstNumber: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GST format (e.g. 27AAAAA1111A1Z1)'),
  panNumber: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN format (e.g. AAAAA1111A)'),
  taxRegistrationNumber: z.string().min(2, 'Tax Registration Number is required'),
  website: z.string().url('Invalid website URL').or(z.literal('')),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  alternatePhone: z.string().optional(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
});

const contactSchema = z.object({
  primaryContact: z.string().min(2, 'Primary Contact name is required'),
  jobTitle: z.string().min(2, 'Job Title is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone must be at least 10 digits'),
  mobile: z.string().min(10, 'Mobile must be at least 10 digits'),
});

const addressSchema = z.object({
  addressLine1: z.string().min(5, 'Address Line 1 must be at least 5 characters'),
  addressLine2: z.string().optional(),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  country: z.string().min(2, 'Country is required'),
  postalCode: z.string().regex(/^[0-9]{5,6}$/, 'Postal code must be 5 or 6 digits'),
});

const bankSchema = z.object({
  bankName: z.string().min(2, 'Bank Name is required'),
  accountHolder: z.string().min(2, 'Account Holder Name is required'),
  accountNumber: z.string().regex(/^[0-9]{9,18}$/, 'Account Number must be between 9 and 18 digits'),
  ifscSwift: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC format (e.g. HDFC0000104)'),
  branch: z.string().min(2, 'Branch Name is required'),
  upiId: z.string().optional(),
});

const profileFormSchema = z.object({
  company: companySchema,
  contact: contactSchema,
  address: addressSchema,
  bank: bankSchema,
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(8, 'Password must be at least 8 characters'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(8, 'Password must be at least 8 characters'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type PasswordChangeValues = z.infer<typeof passwordChangeSchema>;

export default function ProfilePage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // --- UI STATES ---
  const [activeTab, setActiveTab] = React.useState<'business' | 'documents' | 'banking' | 'security'>('business');
  const [isEditing, setIsEditing] = React.useState(false);
  const [theme, setTheme] = React.useState(() => localStorage.getItem('po_dashboard_theme') || 'light');
  
  // Modals & previews state
  const [viewingDoc, setViewingDoc] = React.useState<{ type: string; name: string } | null>(null);
  const [isTwoFactorModalOpen, setIsTwoFactorModalOpen] = React.useState(false);
  const [isVerifyingBank, setIsVerifyingBank] = React.useState(false);
  const [isUploadingDocType, setIsUploadingDocType] = React.useState<string | null>(null);

  // --- THEME SYNC ---
  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('po_dashboard_theme', next);
    toast({
      title: 'Theme Toggled',
      description: `Switched to ${next} theme.`,
      variant: 'info'
    });
  };

  // --- TANSTACK QUERIES & MUTATIONS ---

  // 1. Profile details query
  const { data: profileData, isLoading: isProfileLoading, refetch: refetchProfile } = useQuery({
    queryKey: ['vendorProfile'],
    queryFn: () => vendorProfileService.getProfile(),
  });

  // 2. KPI metrics query
  const { data: kpis, isLoading: isKpisLoading, refetch: refetchKpis } = useQuery({
    queryKey: ['vendorProfileKPIs'],
    queryFn: () => vendorProfileService.getKPIs(),
  });

  // 3. Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: (updatedValues: any) => vendorProfileService.updateProfile(updatedValues),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendorProfile'] });
      toast({
        title: 'Profile Saved',
        description: 'Your company profile information was updated successfully.',
        variant: 'success',
      });
      setIsEditing(false);
    },
    onError: (err: any) => {
      toast({
        title: 'Update Failed',
        description: err.message || 'An error occurred while saving the profile.',
        variant: 'destructive',
      });
    },
  });

  // 4. Verify bank mutation
  const verifyBankMutation = useMutation({
    mutationFn: () => vendorProfileService.verifyBank(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendorProfile'] });
      toast({
        title: 'Bank Verified',
        description: 'Your bank account was verified successfully via secure mock penny-drop.',
        variant: 'success',
      });
    },
    onSettled: () => {
      setIsVerifyingBank(false);
    }
  });

  // 5. Upload document mutation
  const uploadDocMutation = useMutation({
    mutationFn: ({ docType, fileName }: { docType: keyof VendorProfile['documents']; fileName: string }) =>
      vendorProfileService.uploadDocument(docType, fileName),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['vendorProfile'] });
      let readableName = variables.docType.replace(/([A-Z])/g, ' $1');
      readableName = readableName.charAt(0).toUpperCase() + readableName.slice(1);
      toast({
        title: 'Document Uploaded',
        description: `${readableName} file was uploaded successfully.`,
        variant: 'success',
      });
    },
    onSettled: () => {
      setIsUploadingDocType(null);
    }
  });

  // 6. Delete document mutation
  const deleteDocMutation = useMutation({
    mutationFn: (docType: keyof VendorProfile['documents']) => vendorProfileService.deleteDocument(docType),
    onSuccess: (_, docType) => {
      queryClient.invalidateQueries({ queryKey: ['vendorProfile'] });
      let readableName = docType.replace(/([A-Z])/g, ' $1');
      readableName = readableName.charAt(0).toUpperCase() + readableName.slice(1);
      toast({
        title: 'Document Deleted',
        description: `${readableName} file was deleted successfully.`,
        variant: 'warning',
      });
    },
  });

  // --- FORM INITIALIZATION ---
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
    watch,
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    mode: 'onChange',
  });

  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm<PasswordChangeValues>({
    resolver: zodResolver(passwordChangeSchema),
  });

  // Hydrate form when profile data loads
  React.useEffect(() => {
    if (profileData) {
      reset({
        company: profileData.company,
        contact: profileData.contact,
        address: profileData.address,
        bank: profileData.bank,
      });
    }
  }, [profileData, reset]);

  // Watch fields for real-time progress & checklist check
  const watchedValues = watch();

  // --- PROGRESS & CHECKLIST CALCULATION ---
  const checklist = React.useMemo(() => {
    if (!watchedValues.company) return [];

    const companyInfoValid = !!(
      watchedValues.company.companyName &&
      watchedValues.company.legalBusinessName &&
      watchedValues.company.businessType &&
      watchedValues.company.gstNumber &&
      watchedValues.company.panNumber
    );

    const contactInfoValid = !!(
      watchedValues.contact?.primaryContact &&
      watchedValues.contact?.email &&
      watchedValues.contact?.mobile
    );

    const gstDetailsValid = !!(
      watchedValues.company.gstNumber &&
      profileData?.documents.gstCertificate
    );

    const bankDetailsValid = !!(
      watchedValues.bank?.bankName &&
      watchedValues.bank?.accountNumber &&
      watchedValues.bank?.ifscSwift &&
      profileData?.bank.verified
    );

    const docs = profileData?.documents;
    const docsUploadedCount = docs
      ? [
          docs.gstCertificate,
          docs.panCard,
          docs.businessRegistration,
          docs.msmeCertificate,
          docs.cancelledCheque,
        ].filter(Boolean).length
      : 0;

    const documentsValid = docsUploadedCount >= 3;

    return [
      { id: 'company', label: 'Company Info Details', completed: companyInfoValid },
      { id: 'contact', label: 'Contact Person Details', completed: contactInfoValid },
      { id: 'gst', label: 'GSTIN Details & Copy', completed: gstDetailsValid },
      { id: 'bank', label: 'Bank Remittance Checked', completed: bankDetailsValid },
      { id: 'documents', label: 'Minimum 3 Vault Files', completed: documentsValid, detail: `${docsUploadedCount}/5 core files` },
    ];
  }, [watchedValues, profileData]);

  const completionPercentage = React.useMemo(() => {
    if (checklist.length === 0) return 0;
    const completedCount = checklist.filter((item) => item.completed).length;
    return Math.round((completedCount / checklist.length) * 100);
  }, [checklist]);

  // --- ACTIONS HANDLERS ---

  const handleRefresh = async () => {
    toast({
      title: 'Refreshing',
      description: 'Fetching profile data...',
      variant: 'default',
    });
    await Promise.all([refetchProfile(), refetchKpis()]);
    toast({
      title: 'Profile Updated',
      description: 'Profile dashboard is up to date.',
      variant: 'success',
    });
  };

  const handleSaveProfile = (values: ProfileFormValues) => {
    updateProfileMutation.mutate(values);
  };

  const handleDownloadProfile = () => {
    if (!profileData) return;
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(profileData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `vendor_profile_${profileData.company.vendorId}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    toast({
      title: 'Profile Exported',
      description: 'JSON metadata profile downloaded successfully.',
      variant: 'success',
    });
  };

  const handleVerifyBank = () => {
    setIsVerifyingBank(true);
    verifyBankMutation.mutate();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, docType: keyof VendorProfile['documents']) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploadingDocType(docType);
      uploadDocMutation.mutate({ docType, fileName: file.name });
    }
  };

  const handleDownloadDocFile = (docName: string) => {
    const textBlob = new Blob([`Mock certified content of: ${docName}`], { type: 'text/plain' });
    const downloadUrl = URL.createObjectURL(textBlob);
    const element = document.createElement('a');
    element.href = downloadUrl;
    element.download = docName;
    document.body.appendChild(element);
    element.click();
    element.remove();
    toast({
      title: 'Document Saved',
      description: `Downloaded ${docName} to your local files.`,
      variant: 'success',
    });
  };

  const handlePasswordSubmit = (values: PasswordChangeValues) => {
    vendorProfileService.changePassword(values.currentPassword, values.newPassword).then(() => {
      toast({
        title: 'Credentials Updated',
        description: 'Your password was updated successfully.',
        variant: 'success',
      });
      resetPassword();
      refetchProfile();
    });
  };

  const handleToggle2FA = () => {
    setIsTwoFactorModalOpen(true);
  };

  const confirmToggle2FA = () => {
    if (!profileData) return;
    const nextState = !profileData.security.twoFactorEnabled;
    updateProfileMutation.mutate({
      security: {
        ...profileData.security,
        twoFactorEnabled: nextState,
      },
    });
    setIsTwoFactorModalOpen(false);
    toast({
      title: nextState ? '2FA Enabled' : '2FA Disabled',
      description: nextState ? 'Two-Factor authentication is active.' : 'Two-Factor authentication was deactivated.',
      variant: nextState ? 'success' : 'warning',
    });
  };

  // --- LOADING SKELETON STATE ---
  if (isProfileLoading) {
    return (
      <div className={`space-y-6 p-4 max-w-7xl mx-auto ${theme === 'dark' ? 'dark text-slate-100' : 'text-slate-900'}`}>
        <div className="flex justify-between items-center pb-4 border-b">
          <Skeleton className="h-8 w-48 dark:bg-slate-800" />
          <Skeleton className="h-9 w-32 dark:bg-slate-800" />
        </div>
        <Skeleton className="h-20 w-full dark:bg-slate-800" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="lg:col-span-2 h-96 dark:bg-slate-800" />
          <Skeleton className="h-96 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  const businessTypes = [
    { value: 'Proprietorship', label: 'Proprietorship' },
    { value: 'Partnership', label: 'Partnership' },
    { value: 'Private Limited', label: 'Private Limited' },
    { value: 'Public Limited', label: 'Public Limited' },
    { value: 'LLP', label: 'Limited Liability Partnership' },
  ];

  // Helper input classes for visual styling overrides
  const inputStyleClass = "h-12 bg-white border border-slate-200 text-slate-900 rounded-[10px] focus:ring-2 focus:ring-blue-500 focus:border-blue-500 px-4 py-2.5 shadow-none transition-all disabled:bg-[#F8FAFC] disabled:text-[#64748B] disabled:cursor-not-allowed";

  return (
    <div className={`transition-all duration-300 max-w-7xl mx-auto pb-8 ${theme === 'dark' ? 'dark text-slate-100' : 'text-slate-900'}`}>
      
      {/* ── Page Header Toolbar ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-200 dark:border-slate-850 pb-4 mb-6">
        <div>
          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest block mb-1">
            Vendor Profile Workspace
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-slate-900 dark:text-slate-100 font-extrabold tracking-tight m-0" style={{ fontSize: '32px' }}>
              {profileData?.company.companyName}
            </h1>
            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/20 dark:text-emerald-300">
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
              Verified Partner
            </span>
          </div>
          <div className="text-[#64748B] text-xs font-semibold mt-1.5 flex items-center gap-2">
            <span>Vendor ID: <span className="font-mono font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">{profileData?.company.vendorId}</span></span>
            <span>•</span>
            <span>Registered Date: Jan 15, 2026</span>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-2 mt-4 md:mt-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            className="h-9 w-9 p-0 rounded-lg border-slate-200 dark:border-slate-800 dark:text-slate-350 dark:hover:bg-slate-850"
            title="Toggle theme mode"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="h-9 w-9 p-0 rounded-lg border-slate-200 dark:border-slate-800 dark:text-slate-350 dark:hover:bg-slate-850"
            title="Refresh details"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadProfile}
            className="h-9 px-3.5 text-xs font-semibold rounded-lg border-slate-200 dark:border-slate-800 dark:text-slate-350 dark:hover:bg-slate-850 flex items-center gap-1.5"
          >
            <Download className="h-4 w-4" />
            Export Profile
          </Button>

          {!isEditing ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                setIsEditing(true);
                toast({
                  title: 'Edit Mode Enabled',
                  description: 'All profile inputs are now editable.',
                  variant: 'default',
                });
              }}
              className="h-9 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white border-0 flex items-center gap-1.5 shadow-sm"
            >
              <Edit2 className="h-3.5 w-3.5" />
              Edit Profile
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsEditing(false);
                  if (profileData) {
                    reset({
                      company: profileData.company,
                      contact: profileData.contact,
                      address: profileData.address,
                      bank: profileData.bank,
                    });
                  }
                  toast({
                    title: 'Editing Cancelled',
                    description: 'Changes discarded.',
                    variant: 'info',
                  });
                }}
                className="h-9 px-4 text-xs font-semibold rounded-lg border-slate-200 dark:border-slate-800 dark:text-slate-350 dark:hover:bg-slate-850"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSubmit(handleSaveProfile)}
                disabled={updateProfileMutation.isPending || !isValid}
                className="h-9 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white border-0 flex items-center gap-1.5 shadow-sm"
              >
                {updateProfileMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Changes
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ── Profile Summary Horizontal Strip ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-5">
          {/* Company Logo uploading box */}
          <div className="relative group flex-shrink-0">
            <div className="h-12 w-12 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-base font-bold shadow-sm overflow-hidden">
              {profileData?.documents.companyLogo ? (
                <div className="h-full w-full flex flex-col justify-center items-center bg-slate-900/10">
                  <Building2 className="h-5 w-5 text-white" />
                </div>
              ) : (
                'AP'
              )}
            </div>
            <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 rounded-lg flex items-center justify-center cursor-pointer transition-opacity text-white text-[10px] gap-0.5">
              <Upload className="h-2.5 w-2.5" />
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'companyLogo')}
              />
              Logo
            </label>
          </div>

          <div>
            <div className="text-[10px] text-[#64748B] font-extrabold uppercase tracking-wider">Business Entity</div>
            <div className="font-extrabold text-sm mt-0.5" style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}>{profileData?.company.businessType}</div>
          </div>

          <div className="border-l border-slate-200 dark:border-slate-800 pl-5">
            <div className="text-[10px] text-[#64748B] font-extrabold uppercase tracking-wider">Legal Name</div>
            <div className="font-extrabold text-sm mt-0.5" style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}>{profileData?.company.legalBusinessName}</div>
          </div>

          <div className="border-l border-slate-200 dark:border-slate-800 pl-5">
            <div className="text-[10px] text-[#64748B] font-extrabold uppercase tracking-wider">Tax Registration (GSTIN)</div>
            <div className="font-extrabold text-sm mt-0.5 font-mono" style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}>{profileData?.company.gstNumber}</div>
          </div>
        </div>

        {/* Completion status mini bar */}
        <div 
          className="flex-shrink-0 flex items-center gap-3 border border-slate-200 rounded-xl p-3 shadow-sm bg-white dark:bg-slate-900" 
          style={{ minWidth: '240px' }}
        >
          <div className="flex-grow-1 w-full">
            <div 
              className="flex items-center justify-between text-xs font-bold mb-1.5"
              style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}
            >
              <span>Profile Setup</span>
              <span className="text-blue-600 dark:text-blue-400 font-extrabold">{completionPercentage}%</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5">
              <div
                className="bg-blue-600 dark:bg-blue-500 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between hover:shadow-sm transition-all shadow-none">
          <div>
            <div className="text-[10px] font-extrabold text-[#64748B] uppercase tracking-wider">Active RFQs</div>
            <div className="text-xl font-extrabold mt-1 leading-none" style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}>{kpis?.activeRFQs}</div>
            <div className="text-[10px] text-[#64748B] font-semibold mt-1">assigned bids</div>
          </div>
          <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
            <FileText className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between hover:shadow-sm transition-all shadow-none">
          <div>
            <div className="text-[10px] font-extrabold text-[#64748B] uppercase tracking-wider">Quotations</div>
            <div className="text-xl font-extrabold mt-1 leading-none" style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}>{kpis?.submittedQuotations}</div>
            <div className="text-[10px] text-[#64748B] font-semibold mt-1">submitted proposals</div>
          </div>
          <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-955/40 text-amber-600 dark:text-amber-400">
            <Eye className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between hover:shadow-sm transition-all shadow-none">
          <div>
            <div className="text-[10px] font-extrabold text-[#64748B] uppercase tracking-wider">Purchase Orders</div>
            <div className="text-xl font-extrabold mt-1 leading-none" style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}>{kpis?.activePOs}</div>
            <div className="text-[10px] text-[#64748B] font-semibold mt-1">active commitments</div>
          </div>
          <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between hover:shadow-sm transition-all shadow-none">
          <div>
            <div className="text-[10px] font-extrabold text-[#64748B] uppercase tracking-wider">Outstanding Invoices</div>
            <div className="text-xl font-extrabold mt-1 leading-none" style={{ color: theme === 'dark' ? '#F1F5F9' : '#0F172A' }}>{kpis?.outstandingInvoices}</div>
            <div className="text-[10px] text-[#64748B] font-semibold mt-1">awaiting settlement</div>
          </div>
          <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-955/40 text-rose-600 dark:text-rose-400">
            <Clock className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* ── Main Workspace 70/30 Pane ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left pane: Navigation forms (70%) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Clean Underlined Navigation Tabs */}
          <div className="border-b border-slate-200 dark:border-slate-800">
            <nav className="flex flex-wrap -mb-px gap-6" aria-label="Tabs">
              {[
                { id: 'business', label: 'Business Information', icon: Building2 },
                { id: 'documents', label: 'Documents Vault', icon: FileText },
                { id: 'banking', label: 'Banking Details', icon: Landmark },
                { id: 'security', label: 'Security & Settings', icon: Shield },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`pb-3 px-1 flex items-center gap-2 border-b-2 font-bold text-xs uppercase tracking-wider transition-all duration-200 bg-transparent border-0 cursor-pointer ${
                      isActive
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-350'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <form onSubmit={handleSubmit(handleSaveProfile)} className="space-y-6">
            
            {/* ──── BUSINESS INFORMATION TAB ──── */}
            {activeTab === 'business' && (
              <div className="space-y-6">
                
                {/* Section 1: Business Details */}
                <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                  <CardHeader className="pb-3 border-bottom border-slate-100 dark:border-slate-850">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-blue-600" />
                      Business Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Company Name"
                        disabled={!isEditing}
                        error={errors.company?.companyName?.message}
                        className={inputStyleClass}
                        {...register('company.companyName')}
                      />
                      <Input
                        label="Legal Entity Name"
                        disabled={!isEditing}
                        error={errors.company?.legalBusinessName?.message}
                        className={inputStyleClass}
                        {...register('company.legalBusinessName')}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Vendor Identification ID"
                        disabled={true}
                        className="h-12 border border-slate-200 rounded-[10px] px-4 py-2.5 shadow-none"
                        style={{
                          backgroundColor: '#F8FAFC',
                          borderColor: '#E5E7EB',
                          color: '#64748B',
                          cursor: 'not-allowed'
                        }}
                        {...register('company.vendorId')}
                      />
                      <Select
                        label="Corporate Entity Type"
                        disabled={!isEditing}
                        options={businessTypes}
                        error={errors.company?.businessType?.message}
                        className="h-12 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 rounded-[10px] px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-none transition-all"
                        {...register('company.businessType')}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                        Business Description
                      </label>
                      <textarea
                        disabled={!isEditing}
                        rows={3}
                        placeholder="Describe your core product offerings, service niches, and operational capacities..."
                        className={`flex w-full rounded-[10px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-200 ${
                          errors.company?.description ? 'border-red-500 focus:ring-red-550' : ''
                        }`}
                        {...register('company.description')}
                      />
                      {errors.company?.description && (
                        <p className="mt-1 text-xs text-red-600">{errors.company.description.message}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Section 2: Tax Details */}
                <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                  <CardHeader className="pb-3 border-bottom border-slate-100 dark:border-slate-850">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Shield className="h-4 w-4 text-blue-600" />
                      Tax Registry Codes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Input
                        label="GST Number"
                        disabled={!isEditing}
                        placeholder="GSTIN (e.g. 27AAAAA1111A1Z1)"
                        error={errors.company?.gstNumber?.message}
                        className={inputStyleClass}
                        {...register('company.gstNumber')}
                      />
                      <Input
                        label="Permanent Account (PAN)"
                        disabled={!isEditing}
                        placeholder="PAN (e.g. AAAAA1111A)"
                        error={errors.company?.panNumber?.message}
                        className={inputStyleClass}
                        {...register('company.panNumber')}
                      />
                      <Input
                        label="Tax Registry Number"
                        disabled={!isEditing}
                        placeholder="Tax Reg ID"
                        error={errors.company?.taxRegistrationNumber?.message}
                        className={inputStyleClass}
                        {...register('company.taxRegistrationNumber')}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Section 3: Representative & Communication details */}
                <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                  <CardHeader className="pb-3 border-bottom border-slate-100 dark:border-slate-850">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <User className="h-4 w-4 text-blue-600" />
                      Representative & Sourcing Contact
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Primary Contact Name"
                        disabled={!isEditing}
                        error={errors.contact?.primaryContact?.message}
                        className={inputStyleClass}
                        {...register('contact.primaryContact')}
                      />
                      <Input
                        label="Job Designation / Title"
                        disabled={!isEditing}
                        error={errors.contact?.jobTitle?.message}
                        className={inputStyleClass}
                        {...register('contact.jobTitle')}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="md:col-span-2">
                        <Input
                          label="Representative Email"
                          disabled={!isEditing}
                          error={errors.contact?.email?.message}
                          className={inputStyleClass}
                          {...register('contact.email')}
                        />
                      </div>
                      <div>
                        <Input
                          label="Representative Mobile"
                          disabled={!isEditing}
                          error={errors.contact?.mobile?.message}
                          className={inputStyleClass}
                          {...register('contact.mobile')}
                        />
                      </div>
                      <div>
                        <Input
                          label="Corporate Desk Phone"
                          disabled={!isEditing}
                          error={errors.contact?.phone?.message}
                          className={inputStyleClass}
                          {...register('contact.phone')}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-850">
                      <Input
                        label="Corporate Website URL"
                        disabled={!isEditing}
                        placeholder="https://company.com"
                        error={errors.company?.website?.message}
                        className={inputStyleClass}
                        {...register('company.website')}
                      />
                      <Input
                        label="Alternate Business Email"
                        disabled={!isEditing}
                        error={errors.company?.email?.message}
                        className={inputStyleClass}
                        {...register('company.email')}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Section 4: Address Details */}
                <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                  <CardHeader className="pb-3 border-bottom border-slate-100 dark:border-slate-850">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-blue-600" />
                      Physical Address Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Address Line 1"
                        disabled={!isEditing}
                        error={errors.address?.addressLine1?.message}
                        className={inputStyleClass}
                        {...register('address.addressLine1')}
                      />
                      <Input
                        label="Address Line 2 (Optional)"
                        disabled={!isEditing}
                        error={errors.address?.addressLine2?.message}
                        className={inputStyleClass}
                        {...register('address.addressLine2')}
                      />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <Input
                        label="City"
                        disabled={!isEditing}
                        error={errors.address?.city?.message}
                        className={inputStyleClass}
                        {...register('address.city')}
                      />
                      <Input
                        label="State"
                        disabled={!isEditing}
                        error={errors.address?.state?.message}
                        className={inputStyleClass}
                        {...register('address.state')}
                      />
                      <Input
                        label="Country"
                        disabled={!isEditing}
                        error={errors.address?.country?.message}
                        className={inputStyleClass}
                        {...register('address.country')}
                      />
                      <Input
                        label="Postal Code"
                        disabled={!isEditing}
                        placeholder="Zip/Postal"
                        error={errors.address?.postalCode?.message}
                        className={inputStyleClass}
                        {...register('address.postalCode')}
                      />
                    </div>
                  </CardContent>
                </Card>

              </div>
            )}

            {/* ──── BANKING DETAILS TAB ──── */}
            {activeTab === 'banking' && (
              <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                <CardHeader className="flex flex-row items-center justify-between pb-3 border-bottom border-slate-100 dark:border-slate-850">
                  <div>
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Landmark className="h-4 w-4 text-blue-600" />
                      Remittance Bank Account Details
                    </CardTitle>
                  </div>
                  {profileData?.bank.verified ? (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-2.5 py-1 rounded-full ring-1 ring-emerald-600/20">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-955/20 px-2.5 py-1 rounded-full ring-1 ring-amber-600/20">
                      <AlertCircle className="h-3.5 w-3.5" /> Unverified Account
                    </span>
                  )}
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Bank Entity Name"
                      disabled={!isEditing}
                      error={errors.bank?.bankName?.message}
                      className={inputStyleClass}
                      {...register('bank.bankName')}
                    />
                    <Input
                      label="Account Holder Name"
                      disabled={!isEditing}
                      error={errors.bank?.accountHolder?.message}
                      className={inputStyleClass}
                      {...register('bank.accountHolder')}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      label="Account Number"
                      disabled={!isEditing}
                      error={errors.bank?.accountNumber?.message}
                      className={inputStyleClass}
                      {...register('bank.accountNumber')}
                    />
                    <Input
                      label="IFSC / SWIFT Identification"
                      disabled={!isEditing}
                      placeholder="e.g. HDFC0000104"
                      error={errors.bank?.ifscSwift?.message}
                      className={inputStyleClass}
                      {...register('bank.ifscSwift')}
                    />
                    <Input
                      label="Branch Location"
                      disabled={!isEditing}
                      error={errors.bank?.branch?.message}
                      className={inputStyleClass}
                      {...register('bank.branch')}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end pt-2 border-t border-slate-100 dark:border-slate-850">
                    <Input
                      label="UPI Address ID (Optional)"
                      disabled={!isEditing}
                      placeholder="e.g. companyname@bank"
                      error={errors.bank?.upiId?.message}
                      className={inputStyleClass}
                      {...register('bank.upiId')}
                    />
                    <div className="pb-0.5">
                      <Button
                        type="button"
                        variant={profileData?.bank.verified ? "ghost" : "outline"}
                        disabled={profileData?.bank.verified || isVerifyingBank}
                        onClick={handleVerifyBank}
                        className="w-full h-12 text-xs font-bold gap-1.5 dark:border-slate-800 dark:hover:bg-slate-850 flex items-center justify-center rounded-[10px]"
                      >
                        {isVerifyingBank ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Verifying Bank Deposit...
                          </>
                        ) : profileData?.bank.verified ? (
                          <>
                            <ShieldCheck className="h-4 w-4 text-emerald-600 animate-bounce" /> Verified Bank Account
                          </>
                        ) : (
                          'Run Penny-Drop Verification'
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

          </form>

          {/* ──── BUSINESS DOCUMENTS VAULT TAB ──── */}
          {activeTab === 'documents' && (
            <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
              <CardHeader className="pb-3 border-bottom border-slate-100 dark:border-slate-850">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-600" />
                  Regulatory Document Vault
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {Object.values(profileData?.documents || {}).filter(Boolean).length === 0 ? (
                  <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
                    <FileText className="h-12 w-12 mx-auto text-slate-400" />
                    <h3 className="text-base font-semibold text-slate-700 dark:text-slate-350">Secure vault is empty</h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Provide GST certificates, MSME classifications, and corporate registrations to satisfy regulatory audits.
                    </p>
                    <div className="pt-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          const input = document.getElementById('file-gstCertificate');
                          input?.click();
                        }}
                        className="text-xs font-semibold gap-1.5"
                      >
                        <Upload className="h-4 w-4" /> Upload First Document
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-borderless text-left text-xs m-0 align-middle">
                      <thead>
                        <tr className="border-bottom border-slate-150 dark:border-slate-800 text-slate-400 dark:text-slate-500 uppercase tracking-wider font-extrabold" style={{ fontSize: '10px' }}>
                          <th className="pb-3">Certificate Type</th>
                          <th className="pb-3">Uploaded Filename</th>
                          <th className="pb-3">Upload Date</th>
                          <th className="pb-3">Audit Status</th>
                          <th className="pb-3 text-end">Action Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-700 dark:text-slate-300 font-semibold">
                        {[
                          { key: 'gstCertificate', label: 'GST Certificate' },
                          { key: 'panCard', label: 'PAN Card Copy' },
                          { key: 'businessRegistration', label: 'Business Registration' },
                          { key: 'msmeCertificate', label: 'MSME Certificate' },
                          { key: 'isoCertificate', label: 'ISO Certificate' },
                          { key: 'cancelledCheque', label: 'Cancelled Cheque' },
                          { key: 'companyLogo', label: 'Company Logo' },
                        ].map((doc) => {
                          const fileObj = profileData?.documents[doc.key as keyof VendorProfile['documents']];
                          const inputId = `file-${doc.key}`;

                          return (
                            <tr key={doc.key} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/10">
                              <td className="py-3.5 font-bold text-slate-800 dark:text-slate-200">{doc.label}</td>
                              <td className="py-3.5 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                                {fileObj ? fileObj.name : <span className="text-slate-350 italic">Not Uploaded</span>}
                              </td>
                              <td className="py-3.5 text-slate-500 dark:text-slate-400">
                                {fileObj ? fileObj.uploadDate : '—'}
                              </td>
                              <td className="py-3.5">
                                {fileObj ? (
                                  <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                    fileObj.status === 'verified' 
                                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-405' 
                                      : 'bg-amber-50 text-amber-800 dark:bg-amber-955/20 dark:text-amber-405'
                                  }`}>
                                    {fileObj.status}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 px-2 py-0.5 text-[9px] font-extrabold uppercase">
                                    Missing
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 text-end">
                                <div className="flex items-center justify-end gap-1">
                                  <input
                                    id={inputId}
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => handleFileChange(e, doc.key as any)}
                                  />

                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={!fileObj}
                                    className="h-8 w-8 p-0 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:bg-slate-850"
                                    title="View certified details"
                                    onClick={() => setViewingDoc({ type: doc.label, name: fileObj?.name || '' })}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>

                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={!fileObj}
                                    className="h-8 w-8 p-0 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:bg-slate-850"
                                    title="Download document copy"
                                    onClick={() => handleDownloadDocFile(fileObj?.name || '')}
                                  >
                                    <Download className="h-4 w-4" />
                                  </Button>

                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 rounded-lg text-blue-600 hover:text-blue-800 dark:hover:bg-slate-850"
                                    title={fileObj ? "Replace existing upload" : "Upload copy"}
                                    onClick={() => document.getElementById(inputId)?.click()}
                                  >
                                    {isUploadingDocType === doc.key ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Upload className="h-4 w-4" />
                                    )}
                                  </Button>

                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={!fileObj}
                                    className="h-8 w-8 p-0 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-955/20 text-rose-600"
                                    title="Delete vault entry"
                                    onClick={() => {
                                      if (confirm(`Are you sure you want to delete the uploaded ${doc.label}?`)) {
                                        deleteDocMutation.mutate(doc.key as any);
                                      }
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ──── SECURITY & CONFIGURATIONS TAB ──── */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              
              {/* Notifications preferences switches */}
              <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                <CardHeader className="pb-3 border-bottom border-slate-100 dark:border-slate-850">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Bell className="h-4 w-4 text-blue-600" />
                    Mailing Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  {[
                    { key: 'emailNotifications', label: 'Email Alerts', desc: 'Send core invoice and order notifications directly to business email' },
                    { key: 'smsNotifications', label: 'SMS Carrier Alerts', desc: 'Forward critical PO releases to verified contact mobiles' },
                    { key: 'orderUpdates', label: 'Purchase Order Updates', desc: 'Alert when procurement managers release or amend PO releases' },
                    { key: 'quotationUpdates', label: 'RFQ & Bid Updates', desc: 'Send triggers when new RFQs are published' },
                    { key: 'invoiceUpdates', label: 'Invoice Settlement Updates', desc: 'Receive confirmations upon successful payment credit audits' },
                  ].map((preference) => {
                    const isChecked = !!(profileData?.preferences[preference.key as keyof typeof profileData.preferences]);
                    return (
                      <div key={preference.key} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-850 last:border-0">
                        <div className="space-y-0.5">
                          <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {preference.label}
                          </label>
                          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">{preference.desc}</p>
                        </div>
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!profileData) return;
                              updateProfileMutation.mutate({
                                preferences: {
                                  ...profileData.preferences,
                                  [preference.key]: !isChecked
                                }
                              });
                            }}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none border-0 ${
                              isChecked ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                isChecked ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* cyclic password updating form */}
              <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                <CardHeader className="pb-3 border-bottom border-slate-100 dark:border-slate-850">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Key className="h-4 w-4 text-blue-600" />
                    Change Portal Password
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      type="password"
                      label="Current Password"
                      error={passwordErrors.currentPassword?.message}
                      className={inputStyleClass}
                      {...registerPassword('currentPassword')}
                    />
                    <Input
                      type="password"
                      label="New Password"
                      error={passwordErrors.newPassword?.message}
                      className={inputStyleClass}
                      {...registerPassword('newPassword')}
                    />
                    <Input
                      type="password"
                      label="Confirm New Password"
                      error={passwordErrors.confirmPassword?.message}
                      className={inputStyleClass}
                      {...registerPassword('confirmPassword')}
                    />
                  </div>
                  <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-850">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={handleSubmitPassword(handlePasswordSubmit)}
                      className="h-9 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white border-0"
                    >
                      Change Password
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Multi-Factor protocol configurations */}
              <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                <CardHeader className="pb-3 border-bottom border-slate-100 dark:border-slate-850">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-600" />
                    Identity Audits & Multi-Factor (MFA)
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-5">
                  <div className="flex items-center justify-between py-2">
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 m-0">Two-Factor Authentication (2FA)</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                        Adds an extra layer of safety by prompting for code checks on login attempts.
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={handleToggle2FA}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none border-0 ${
                          profileData?.security.twoFactorEnabled ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            profileData?.security.twoFactorEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-850 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <h5 className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-wider">Last Login Session</h5>
                      <p className="text-xs text-slate-800 dark:text-slate-200 font-bold">
                        {profileData?.security.lastLogin 
                          ? new Date(profileData.security.lastLogin).toLocaleString() 
                          : 'Unknown'}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <h5 className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-wider">Authorized Devices</h5>
                      <ul className="text-xs text-slate-650 dark:text-slate-400 space-y-1 font-semibold list-disc list-inside p-0 m-0">
                        {profileData?.security.recentDevices.map((device, idx) => (
                          <li key={idx}>{device}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

            </div>
          )}

        </div>

        {/* Right pane: Sticky metadata stacked sidebar (30%) */}
        <div className="space-y-6 lg:sticky lg:top-6 h-fit">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-150 dark:divide-slate-850 overflow-hidden shadow-sm">
            
            {/* Section 1: Verification badge details */}
            <div className="p-4">
              <h3 className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Compliance Status</h3>
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-450 font-bold text-sm">
                <ShieldCheck className="h-4.5 w-4.5" />
                <span>Verified Partner Status</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Your credentials have been successfully audited, approved, and cleared for compliance audits.
              </p>
            </div>

            {/* Section 2: Completion Checklist */}
            <div className="p-4">
              <h3 className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Completion Checklist</h3>
              <div className="space-y-3">
                {checklist.map((item) => (
                  <div key={item.id} className="flex items-start gap-2.5">
                    <div className={`p-0.5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      item.completed 
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' 
                        : 'bg-rose-50 text-rose-500 dark:bg-rose-955/20 dark:text-rose-455'
                    }`}>
                      {item.completed ? <Check className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                    </div>
                    <div>
                      <span className={`text-xs font-semibold ${item.completed ? 'text-slate-700 dark:text-slate-300' : 'text-rose-700 dark:text-rose-400 font-bold'}`}>
                        {item.label}
                      </span>
                      {item.detail && <span className="text-[9px] text-slate-400 font-mono ml-1.5">{item.detail}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: Recent Activity feed */}
            <div className="p-4">
              <h3 className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Recent Activity</h3>
              <div className="space-y-3.5">
                {profileData?.recentActivity.slice(0, 4).map((activity) => (
                  <div key={activity.id} className="flex gap-2.5">
                    <div className="p-1 rounded-full bg-slate-50 dark:bg-slate-850 text-slate-400 flex-shrink-0 h-6 w-6 flex items-center justify-center">
                      <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight m-0">{activity.action}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 m-0 mt-0.5">{activity.detail}</p>
                      <span className="text-[9px] text-slate-400 mt-1 block">{new Date(activity.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 4: Quick links */}
            <div className="p-4">
              <h3 className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5">Quick Actions</h3>
              <div className="flex flex-col gap-1.5">
                {[
                  { label: 'View RFQs', href: '/vendor/rfqs' },
                  { label: 'View Quotations', href: '/vendor/quotations' },
                  { label: 'Manage Purchase Orders', href: '/vendor/purchase-orders' },
                  { label: 'Invoices & Payments', href: '/vendor/invoices' },
                ].map((action, idx) => (
                  <a
                    key={idx}
                    href={action.href}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 dark:border-slate-850 hover:border-blue-200 dark:hover:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-850/20 text-xs font-bold text-slate-700 dark:text-slate-350 text-decoration-none transition-all duration-200"
                  >
                    <span className="flex items-center gap-2">
                      <ChevronRight className="h-3 w-3 text-slate-400" />
                      {action.label}
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* Section 5: Support contact channels */}
            <div className="p-4 bg-slate-50/50 dark:bg-slate-850/10">
              <h3 className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Support Sourcing Desk</h3>
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 font-semibold">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-450" />
                  <a href="mailto:support@procurehub.com" className="text-slate-600 dark:text-slate-400 text-decoration-none hover:underline">support@procurehub.com</a>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-450" />
                  <span>+1 (800) 555-0199</span>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* ── Document Preview Modal ── */}
      <Dialog
        isOpen={!!viewingDoc}
        onClose={() => setViewingDoc(null)}
        title={`Document Preview - ${viewingDoc?.type}`}
        description="Encrypted vendor registration document details"
        size="md"
        footer={
          <Button variant="outline" size="sm" onClick={() => setViewingDoc(null)} className="dark:border-slate-800">
            Close Viewer
          </Button>
        }
      >
        {viewingDoc && (
          <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-lg border border-slate-200 dark:border-slate-850 text-center font-mono">
            <FileText className="h-16 w-16 mx-auto mb-4 text-blue-600 dark:text-blue-500 animate-pulse" />
            <h3 className="text-sm font-semibold mb-2 text-slate-850 dark:text-slate-200">{viewingDoc.name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Simulated PDF preview. Registry signatures verified and compliant.
            </p>
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 text-left text-[11px] text-slate-500 space-y-1">
              <p><strong>Registry Hash (SHA256):</strong> c39b4bca4e650dfb6c6bbf8db5e905e3f438a1bb40212f4581f1cd9391ab1a12</p>
              <p><strong>Uploaded Date:</strong> {new Date().toLocaleDateString()}</p>
              <p><strong>Tax Verification Audit Code:</strong> STATUS_OK (0x992B)</p>
            </div>
          </div>
        )}
      </Dialog>

      {/* ── Multi-Factor Confirmation Modal ── */}
      <Dialog
        isOpen={isTwoFactorModalOpen}
        onClose={() => setIsTwoFactorModalOpen(false)}
        title={profileData?.security.twoFactorEnabled ? "Deactivate Two-Factor?" : "Enable Two-Factor Authentication?"}
        description="Registry identity credentials safety confirm"
        size="sm"
        footer={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsTwoFactorModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={confirmToggle2FA}>
              Confirm
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-650 dark:text-slate-455 leading-relaxed">
            {profileData?.security.twoFactorEnabled 
              ? "Disabling Multi-Factor Authentication will reduce your portal credentials security status. You will no longer be prompted for one-time code requests upon login."
              : "Enabling Multi-Factor protocols will secure your procurement contract records. Next time you authenticate, you must satisfy an MFA authenticator code prompt."}
          </p>
        </div>
      </Dialog>

    </div>
  );
}
