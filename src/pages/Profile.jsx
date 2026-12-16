import { useToast } from '@/components/ui/use-toast';

import React, { useState, useEffect } from "react";
import localApi from "@/api/localClient";
import { api as base44 } from "@/api/apiAdapter";
import { useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Check, Upload, Camera, Key, RotateCcw, Square } from "lucide-react";
import { format, differenceInYears } from "date-fns";
import { ro } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Profile() {
  const { toast } = useToast();
  // VERSIUNE: 1.0.3 - ADAUGAT SCHIMBARE PAROLA
  const [user, setUser] = useState(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentWeight, setCurrentWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [height, setHeight] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [startDate, setStartDate] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    localApi.auth.me().then(userData => {
      console.log('User data loaded:', userData);
      console.log('VERIFICARE NUME:', { first_name: userData.first_name, last_name: userData.last_name });
      setUser(userData);
      setFirstName(userData.first_name || "");
      setLastName(userData.last_name || "");
      setPhone(userData.phone || "");
      setCurrentWeight(userData.current_weight || "");
      setTargetWeight(userData.target_weight || "");
      setHeight(userData.height || "");
      setGender(userData.gender || "");
      
      // Fix date format: "2025-11-06T00:00:00.000Z" -> "2025-11-06"
      const formatDateForInput = (dateStr) => {
        if (!dateStr) return "";
        return dateStr.split('T')[0]; // Ia doar partea de dată
      };
      
      setStartDate(formatDateForInput(userData.start_date) || format(new Date(), 'yyyy-MM-dd'));
      const formattedBirthDate = formatDateForInput(userData.birth_date);
      setBirthDate(formattedBirthDate || "");
      
      // Calculează vârsta din data nașterii
      if (formattedBirthDate) {
        const ageCalculated = differenceInYears(new Date(), new Date(formattedBirthDate));
        setAge(ageCalculated.toString());
        console.log('Vârsta calculată din data nașterii:', ageCalculated, 'ani');
      } else {
        setAge(userData.age || "");
      }
      
      setCountry(userData.country || "");
      setCity(userData.city || "");
      
      console.log('Profile loaded:', {
        country: userData.country,
        city: userData.city,
        birth_date: formattedBirthDate,
        calculated_age: formattedBirthDate ? differenceInYears(new Date(), new Date(formattedBirthDate)) : null
      });
    }).catch(() => {});
  }, []);

  const updateProfileMutation = useMutation({
    mutationFn: (data) => {
      console.log('Salvez datele:', data);
      return localApi.auth.updateProfile(data);
    },
    onSuccess: (updatedUser) => {
      console.log('Date salvate cu succes:', updatedUser);
      setUser(updatedUser);
      toast({ title: 'Succes', description: 'Datele de profil au fost salvate.' });
    },
    onError: (error) => {
      console.error('Eroare la salvare:', error);
      toast({ title: 'Eroare', description: 'Eroare la salvare: ' + error.message, variant: 'destructive' });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }) => {
      return localApi.auth.changePassword(currentPassword, newPassword);
    },
    onSuccess: () => {
      toast({ title: 'Succes', description: 'Parola a fost schimbată cu succes.' });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error) => {
      console.error('Eroare la schimbarea parolei:', error);
      toast({ title: 'Eroare', description: error.message, variant: 'destructive' });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const dataToSave = {
      first_name: firstName || null,
      last_name: lastName || null,
      phone: phone || null,
      current_weight: currentWeight ? parseFloat(currentWeight) : null,
      target_weight: targetWeight ? parseFloat(targetWeight) : null,
      height: height ? parseFloat(height) : null,
      age: age ? parseInt(age) : null,
      gender: gender || null,
      start_date: startDate || null,
      birth_date: birthDate || null,
      country: country || null,
      city: city || null,
    };
    
    console.log('Trimit datele spre salvare:', dataToSave);
    updateProfileMutation.mutate(dataToSave);
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      toast({ title: 'Eroare validare', description: 'Parolele nu se potrivesc!', variant: 'destructive' });
      return;
    }
    
    if (newPassword.length < 6) {
      toast({ title: 'Eroare validare', description: 'Parola nouă trebuie să aibă minim 6 caractere!', variant: 'destructive' });
      return;
    }
    
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      // Convertește imaginea la base64 direct (fără server upload)
      const reader = new FileReader();
      reader.onload = async (event) => {
        const img = new Image();
        img.onload = async () => {
          // Resize și compress imaginea
          const canvas = document.createElement('canvas');
          const MAX_SIZE = 400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Convert to base64 (JPEG, calitate 0.7 pentru compresia)
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          
          // Salvează direct în profil
          await updateProfileMutation.mutateAsync({ profile_picture: compressedBase64 });
          setUploadingPhoto(false);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error uploading photo:', error);
      alert('Eroare la încărcarea pozei');
      setUploadingPhoto(false);
    }
  };

  const calculateBMI = () => {
    if (!currentWeight || !height) return null;
    const heightInMeters = height / 100;
    return (currentWeight / (heightInMeters * heightInMeters)).toFixed(1);
  };

  const bmi = calculateBMI();
  const subscriptionTypes = {
    trial: { label: "Perioadă de probă", color: "border-transparent bg-fill text-label-2" },
    monthly: { label: "Abonament lunar", color: "border-transparent bg-tint-soft text-tint-text" },
    yearly: { label: "Abonament anual", color: "border-transparent bg-tint-soft text-tint-text" }
  };

  // Rânduri tip iOS Settings: etichetă în stânga, câmp/valoare în dreapta
  const rowCls = "flex items-center gap-3 min-h-11 px-4 py-1.5 focus-within:ring-2 focus-within:ring-inset focus-within:ring-tint";
  const rowLabelCls = "w-[42%] shrink-0 min-w-0 break-words text-base text-label";
  const fieldCls = "flex-1 bg-transparent px-0 text-right rounded-none focus-visible:ring-0";

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen">
      <div className="max-w-5xl w-full space-y-6">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-label break-words">Profilul Meu</h1>
          <p className="text-sm text-label-2 mt-1">Gestionează informațiile și abonamentul</p>
        </div>

        {/* User Info Card with Photo */}
        <Card className="p-6">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="relative">
              {user?.profile_picture ? (
                <img 
                  src={user.profile_picture} 
                  alt={user.full_name}
                  className="w-24 h-24 rounded-full object-cover"
                />
              ) : (
                <div className="w-24 h-24 bg-tint-soft rounded-full flex items-center justify-center">
                  <User className="w-12 h-12 text-tint" strokeWidth={1.75} />
                </div>
              )}
              <label 
                htmlFor="photo-upload"
                className={`absolute -bottom-1 -right-1 w-11 h-11 flex items-center justify-center cursor-pointer ${uploadingPhoto ? 'opacity-50' : ''}`}
              >
                <input
                  id="photo-upload"
                  type="file"
                  accept="image/*"
                  className="peer sr-only"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto}
                  aria-label="Schimbă poza de profil"
                />
                <span className="w-8 h-8 rounded-full bg-tint-fill text-white flex items-center justify-center ring-[3px] ring-cell peer-focus-visible:ring-tint">
                  <Camera className="w-4 h-4" strokeWidth={2} />
                </span>
              </label>
            </div>
            <div className="min-w-0 w-full">
              <h2 className="text-xl font-bold text-label break-words">{user?.full_name}</h2>
              <p className="text-sm text-label-2 break-words">{user?.email}</p>
              <div className="flex gap-2 mt-3 justify-center flex-wrap">
                <Badge className={subscriptionTypes[user?.subscription_type || 'trial'].color}>
                  {subscriptionTypes[user?.subscription_type || 'trial'].label}
                </Badge>
                {user?.subscription_expires && (
                  <Badge variant="outline" className="border-transparent bg-fill text-label-2 font-normal">
                    Până la {format(new Date(user.subscription_expires), "d MMM yyyy", { locale: ro })}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Stats */}
        <section>
          <ul className="ios-list">
            <li className="flex items-center justify-between gap-3 min-h-11 px-4 py-3">
              <span className="min-w-0 text-base text-label">Greutate curentă</span>
              <span className="shrink-0 text-base text-label-2">{currentWeight || '-'} kg</span>
            </li>
            <li className="flex items-center justify-between gap-3 min-h-11 px-4 py-3">
              <span className="min-w-0 text-base text-label">Greutate țintă</span>
              <span className="shrink-0 text-base font-semibold text-tint-text">{targetWeight || '-'} kg</span>
            </li>
            <li className="flex items-center justify-between gap-3 min-h-11 px-4 py-3">
              <span className="min-w-0 text-base text-label">IMC</span>
              <span className="shrink-0 text-right">
                <span className="text-base text-label-2">{bmi || '-'}</span>
                {bmi && (
                  <span className="block text-footnote text-label-2">
                    {bmi < 18.5 && 'Subponderal'}
                    {bmi >= 18.5 && bmi < 25 && 'Normal'}
                    {bmi >= 25 && bmi < 30 && 'Supraponderal'}
                    {bmi >= 30 && 'Obezitate'}
                  </span>
                )}
              </span>
            </li>
          </ul>
        </section>

        {/* Edit Profile Form */}
        <section>
          <h2 className="ios-section-header">Actualizează datele tale</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="ios-list">
              <div className={rowCls}>
                <Label htmlFor="firstName" className={rowLabelCls}>Prenume *</Label>
                <Input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ex: Ion"
                  className={fieldCls}
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="lastName" className={rowLabelCls}>Nume *</Label>
                <Input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ex: Popescu"
                  className={fieldCls}
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="phone" className={rowLabelCls}>Telefon</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ex: +40 123 456 789"
                  className={fieldCls}
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="birthDate" className={rowLabelCls}>Data nașterii *</Label>
                <Input
                  id="birthDate"
                  type="date"
                  value={birthDate}
                  onChange={(e) => {
                    setBirthDate(e.target.value);
                    // Calculează automat vârsta când se schimbă data nașterii
                    if (e.target.value) {
                      const ageCalculated = differenceInYears(new Date(), new Date(e.target.value));
                      setAge(ageCalculated.toString());
                    }
                  }}
                  max={new Date().toISOString().split('T')[0]}
                  className={fieldCls}
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="gender" className={rowLabelCls}>Sexul</Label>
                <Select value={gender} onValueChange={setGender}>
                  <SelectTrigger id="gender" className="flex-1 justify-end bg-transparent px-0 rounded-none text-label-2 focus:ring-0">
                    <SelectValue placeholder="Selectează" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Feminin</SelectItem>
                    <SelectItem value="male">Masculin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="ios-list">
              <div className={rowCls}>
                <Label htmlFor="country" className={rowLabelCls}>Țara</Label>
                <Input
                  id="country"
                  name="country"
                  type="text"
                  value={country}
                  onChange={(e) => {
                    console.log('Country changed:', e.target.value);
                    setCountry(e.target.value);
                  }}
                  onInput={(e) => {
                    console.log('Country onInput:', e.target.value);
                    setCountry(e.target.value);
                  }}
                  placeholder="Ex: România"
                  className={fieldCls}
                  autoComplete="off"
                  inputMode="text"
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="city" className={rowLabelCls}>Orașul</Label>
                <Input
                  id="city"
                  name="city"
                  type="text"
                  value={city}
                  onChange={(e) => {
                    console.log('City changed:', e.target.value);
                    setCity(e.target.value);
                  }}
                  onInput={(e) => {
                    console.log('City onInput:', e.target.value);
                    setCity(e.target.value);
                  }}
                  placeholder="Ex: București"
                  className={fieldCls}
                  autoComplete="off"
                  inputMode="text"
                />
              </div>
            </div>

            <div className="ios-list">
              <div className={rowCls}>
                <Label htmlFor="currentWeight" className={rowLabelCls}>Greutate inițială (kg)</Label>
                <Input
                  id="currentWeight"
                  type="number"
                  step="0.1"
                  value={currentWeight}
                  onChange={(e) => setCurrentWeight(e.target.value)}
                  placeholder="Ex: 80"
                  className={fieldCls}
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="targetWeight" className={rowLabelCls}>Greutate țintă (kg)</Label>
                <Input
                  id="targetWeight"
                  type="number"
                  step="0.1"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  placeholder="Ex: 70"
                  className={fieldCls}
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="height" className={rowLabelCls}>Înălțime (cm)</Label>
                <Input
                  id="height"
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="Ex: 170"
                  className={fieldCls}
                />
              </div>
            </div>

            <div>
              <div className="ios-list">
                <div className={rowCls}>
                  <div className={rowLabelCls}>
                    <Label htmlFor="startDate" className="text-base text-label">Data începerii programului</Label>
                    {user?.program_status === 'abandoned' && (
                      <Badge variant="outline" className="mt-1 border-transparent bg-fill text-sys-red font-semibold">
                        Program abandonat
                      </Badge>
                    )}
                  </div>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setStartDate(format(new Date(), 'yyyy-MM-dd'))}
                  className="flex w-full items-center gap-3 min-h-11 px-4 py-3 text-left text-base text-tint-text active:bg-fill"
                >
                  <RotateCcw className="w-5 h-5 shrink-0" strokeWidth={1.75} />
                  <span className="min-w-0">Setează azi</span>
                </button>
                {user?.start_date && user?.program_status !== 'abandoned' && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirm('Ești sigur că vrei să abandonezi/închei programul curent așa cum a rămas?')) {
                        try {
                          const res = await localApi.program.abandon(false);
                          setUser(res.user);
                          toast({ title: 'Program abandonat', description: 'Ciclul curent a fost arhivat ca neterminat.' });
                        } catch (err) {
                          toast({ title: 'Eroare', description: err.message, variant: 'destructive' });
                        }
                      }
                    }}
                    className="flex w-full items-center gap-3 min-h-11 px-4 py-3 text-left text-base text-sys-red active:bg-fill"
                  >
                    <Square className="w-5 h-5 shrink-0" strokeWidth={1.75} />
                    <span className="min-w-0">Abandonează programul</span>
                  </button>
                )}
              </div>
            </div>

            <Button 
              type="submit" 
              size="lg"
              className="w-full"
              disabled={updateProfileMutation.isPending}
            >
              {updateProfileMutation.isPending ? (
                'Se salvează...'
              ) : (
                <>
                  <Check strokeWidth={2} />
                  Salvează modificările
                </>
              )}
            </Button>
          </form>
        </section>

        {/* Change Password */}
        <section>
          <h2 className="ios-section-header">Schimbă Parola</h2>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="ios-list">
              <div className={rowCls}>
                <Label htmlFor="currentPassword" className={rowLabelCls}>Parola actuală *</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Introdu parola actuală"
                  className={fieldCls}
                  required
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="newPassword" className={rowLabelCls}>Parola nouă *</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minim 6 caractere"
                  className={fieldCls}
                  required
                  minLength={6}
                />
              </div>
              <div className={rowCls}>
                <Label htmlFor="confirmPassword" className={rowLabelCls}>Confirmă parola *</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Reintroduces parola nouă"
                  className={fieldCls}
                  required
                  minLength={6}
                />
              </div>
            </div>

            <Button 
              type="submit" 
              variant="outline"
              size="lg"
              className="w-full"
              disabled={changePasswordMutation.isPending}
            >
              {changePasswordMutation.isPending ? (
                'Se schimbă...'
              ) : (
                <>
                  <Key strokeWidth={1.75} />
                  Schimbă Parola
                </>
              )}
            </Button>
          </form>
        </section>

        {/* Program Info */}
        <section>
          <h2 className="ios-section-header">Despre program</h2>
          <ul className="ios-list">
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <div className="text-base text-label">Program de 28 de zile</div>
                <div className="text-sm text-label-2">4 săptămâni complete cu meniuri detaliate</div>
              </div>
            </li>
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <div className="text-base text-label">3 faze distincte</div>
                <div className="text-sm text-label-2">Fiecare fază cu rol specific în metabolism</div>
              </div>
            </li>
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <div className="text-base text-label">Tracking complet</div>
                <div className="text-sm text-label-2">Monitorizare greutate și progres zilnic</div>
              </div>
            </li>
            <li className="flex items-start gap-3 min-h-11 px-4 py-3">
              <Check className="w-5 h-5 text-tint shrink-0 mt-0.5" strokeWidth={2} />
              <div className="min-w-0">
                <div className="text-base text-label">Rețete delicioase</div>
                <div className="text-sm text-label-2">Peste 50 de rețete adaptate pe faze</div>
              </div>
            </li>
          </ul>
        </section>

        {/* Subscription */}
        <section className="space-y-3">
          <h2 className="ios-section-header !pb-0">Abonament</h2>
          <div className="ios-list">
            <div className="flex items-center justify-between gap-3 min-h-11 px-4 py-3">
              <span className="min-w-0 text-base text-label">Status actual</span>
              <Badge className={`shrink-0 ${subscriptionTypes[user?.subscription_type || 'trial'].color}`}>
                {subscriptionTypes[user?.subscription_type || 'trial'].label}
              </Badge>
            </div>
            {user?.subscription_expires && (
              <p className="px-4 py-3 text-sm text-label-2">
                Abonamentul expiră pe {format(new Date(user.subscription_expires), "d MMMM yyyy", { locale: ro })}
              </p>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Card className="p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-lg font-semibold text-label break-words">Abonament Lunar</div>
                  <div className="text-sm text-label-2">Acces complet la toate funcțiile</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-bold text-label">99 RON</div>
                  <div className="text-footnote text-label-2">pe lună</div>
                </div>
              </div>
              <Button variant="outline" className="w-full mt-auto">
                Alege lunar
              </Button>
            </Card>

            <Card className="p-5 flex flex-col gap-4">
              <Badge className="self-start border-transparent bg-tint-soft text-tint-text">Cea mai populară</Badge>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-lg font-semibold text-label break-words">Abonament Anual</div>
                  <div className="text-sm text-label-2">Economisești 40%!</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-bold text-label">699 RON</div>
                  <div className="text-footnote text-label-2">pe an (~58 RON/lună)</div>
                </div>
              </div>
              <Button className="w-full mt-auto">
                Alege anual
              </Button>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
