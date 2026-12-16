
import React, { useState } from "react";
import localApi from "@/api/localClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { TrendingDown, Target, Calendar, Ruler, Leaf, Heart, AlertCircle, Activity, Camera, Upload, X, Shield, User, Check, CheckCircle, Globe, Building2, Sparkles, Rocket } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "../components/LanguageContext";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Onboarding() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = React.useState(null);
  const todayIso = new Date().toISOString();

  const [formData, setFormData] = useState({
    current_weight: "",
    target_weight: "",
    height: "",
    birth_date: "",
    gender: "",
    activity_level: "moderate",
    start_date: "",
    is_vegetarian: false,
    is_vegan: false,
    allergies: [],
    favorite_foods: "",
    profile_picture: "",
    country: "",
    city: ""
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [countries, setCountries] = useState({});
  const [cities, setCities] = useState([]);
  const [errors, setErrors] = useState({});

  React.useEffect(() => {
    setFormData(prev => ({
      ...prev,
      start_date: prev.start_date || formatDateForDisplay(todayIso, prev.country)
    }));
  }, []);

  const isUSCountry = (country) => {
    const value = (country || "").toLowerCase();
    return value.includes("united states") || value === "usa";
  };

  const formatDateForDisplay = (isoDate, country) => {
    if (!isoDate) return "";
    const iso = new Date(isoDate);
    if (Number.isNaN(iso.getTime())) return "";
    const day = String(iso.getUTCDate()).padStart(2, "0");
    const month = String(iso.getUTCMonth() + 1).padStart(2, "0");
    const year = iso.getUTCFullYear();
    return isUSCountry(country) ? `${month}/${day}/${year}` : `${day}.${month}.${year}`;
  };

  const parseDisplayDate = (value, country) => {
    if (!value) return "";
    try {
      let day, month, year;
      if (isUSCountry(country)) {
        const parts = value.split("/");
        if (parts.length !== 3) return "";
        [month, day, year] = parts;
      } else {
        const parts = value.split(".");
        if (parts.length !== 3) return "";
        [day, month, year] = parts;
      }
      const iso = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
      if (Number.isNaN(iso.getTime())) return "";
      return iso.toISOString().split("T")[0];
    } catch (error) {
      return "";
    }
  };
  
  // Verifică user-ul curent
  React.useEffect(() => {
    localApi.auth.me()
      .then(user => {
        setCurrentUser(user);
        
        // ADMINII nu au nevoie de onboarding - navigare directă la aplicație
        if (user.role === 'admin') {
          console.log('Admin detectat în Onboarding - navigare la DailyPlan');
          navigate('/dailyplan');
          return;
        }

        const country = user.country || "";
        setFormData(prev => ({
          ...prev,
          birth_date: formatDateForDisplay(user.birth_date, country),
          country,
          city: user.city || "",
          current_weight: user.current_weight ? String(user.current_weight) : "",
          target_weight: user.target_weight ? String(user.target_weight) : "",
          height: user.height ? String(user.height) : "",
          gender: user.gender || "",
          activity_level: user.activity_level || "moderate",
          start_date: formatDateForDisplay(user.start_date, country) || prev.start_date,
          is_vegetarian: Boolean(user.is_vegetarian),
          is_vegan: Boolean(user.is_vegan),
          allergies: user.allergies
            ? Array.isArray(user.allergies)
              ? user.allergies
              : String(user.allergies).split(',').map(a => a.trim()).filter(Boolean)
            : [],
          favorite_foods: user.favorite_foods || ""
        }));
        if (user.profile_picture) {
          setFormData(prev => ({ ...prev, profile_picture: user.profile_picture }));
          setImagePreview(user.profile_picture);
          setErrors(prev => ({ ...prev, profile_picture: undefined }));
        }
        
        if (user.current_weight && user.target_weight && user.height && user.birth_date && user.gender) {
          console.log('User are date complete - SKIP onboarding');
          navigate('/dashboard');
        }
      })
      .catch(err => console.error('Error loading user:', err));
  }, [navigate]);

  // Încarcă lista de țări
  React.useEffect(() => {
    localApi.countries.list()
      .then(data => {
        // Convert array to object: { "România": ["București", ...], ... }
        const countriesObj = {};
        data.forEach(country => {
          countriesObj[country.name] = country.cities;
        });
        setCountries(countriesObj);
      })
      .catch(err => console.error('Error loading countries:', err));
  }, []);

  const allergenOptions = [
    "Eggs",
    "Dairy",
    "Fish",
    "Shellfish",
    "Tree nuts",
    "Wheat/Gluten",
    "Soy"
  ];

  const allergenTranslations = {
    "Eggs": "Ouă",
    "Dairy": "Lactate",
    "Fish": "Pește",
    "Shellfish": "Fructe de mare",
    "Tree nuts": "Nuci",
    "Wheat/Gluten": "Grâu/Gluten",
    "Soy": "Soia"
  };

  const activityLevels = {
    sedentary: {
      name: { ro: "Sedentar", en: "Sedentary" },
      desc: { ro: "Minim sau fără exerciții", en: "Little or no exercise" }
    },
    light: {
      name: { ro: "Ușor Activ", en: "Lightly Active" },
      desc: { ro: "Exerciții ușoare 1-3 zile/săptămână", en: "Light exercise 1-3 days/week" }
    },
    moderate: {
      name: { ro: "Moderat Activ", en: "Moderately Active" },
      desc: { ro: "Exerciții moderate 3-5 zile/săptămână", en: "Moderate exercise 3-5 days/week" }
    },
    active: {
      name: { ro: "Foarte Activ", en: "Very Active" },
      desc: { ro: "Exerciții intense 6-7 zile/săptămână", en: "Hard exercise 6-7 days/week" }
    },
    very_active: {
      name: { ro: "Extrem de Activ", en: "Extra Active" },
      desc: { ro: "Exerciții foarte intense zilnic", en: "Very hard exercise daily" }
    }
  };

  const handleAllergenToggle = (allergen) => {
    setFormData(prev => {
      const updatedAllergies = prev.allergies.includes(allergen)
        ? prev.allergies.filter(a => a !== allergen)
        : [...prev.allergies, allergen];
      return { ...prev, allergies: updatedAllergies };
    });
    setErrors(prev => ({ ...prev, allergies: undefined }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 10MB original)
      if (file.size > 10 * 1024 * 1024) {
        alert(language === 'ro' ? 'Imaginea este prea mare. Maxim 10MB.' : 'Image is too large. Maximum 10MB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          // Compress and resize image
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 400;
          const MAX_HEIGHT = 400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Convert to base64 with compression (0.7 quality)
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          setFormData(prev => ({ ...prev, profile_picture: compressedBase64 }));
          setImagePreview(compressedBase64);
          setErrors(prev => ({ ...prev, profile_picture: undefined }));
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setFormData(prev => ({ ...prev, profile_picture: "" }));
    setImagePreview(null);
    setErrors(prev => ({ ...prev, profile_picture: undefined }));
  };

  const setField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const requiredFieldsByStep = {
    1: ["birth_date", "gender", "current_weight", "target_weight", "height", "country", "city", "start_date"],
    2: [],
    3: []
  };

  const checkStepFields = (stepNumber) => {
    const fields = requiredFieldsByStep[stepNumber] || [];
    const stepErrors = {};

    fields.forEach(field => {
      const value = formData[field];
      const isEmpty =
        value === null ||
        value === undefined ||
        value === "" ||
        (Array.isArray(value) && value.length === 0);
      if (isEmpty) {
        stepErrors[field] = language === 'ro' ? 'Câmp obligatoriu' : 'Required field';
      }
    });

    if (fields.includes("birth_date")) {
      const iso = parseDisplayDate(formData.birth_date, formData.country || currentUser?.country);
      if (!iso) {
        stepErrors.birth_date = language === 'ro'
          ? `Format corect: ${isUSCountry(formData.country || currentUser?.country) ? 'MM/DD/YYYY' : 'DD.MM.YYYY'}`
          : `Correct format: ${isUSCountry(formData.country || currentUser?.country) ? 'MM/DD/YYYY' : 'DD.MM.YYYY'}`;
      }
    }

    if (fields.includes("start_date")) {
      const iso = parseDisplayDate(formData.start_date, formData.country || currentUser?.country);
      if (!iso) {
        stepErrors.start_date = language === 'ro'
          ? `Format corect: ${isUSCountry(formData.country || currentUser?.country) ? 'MM/DD/YYYY' : 'DD.MM.YYYY'}`
          : `Correct format: ${isUSCountry(formData.country || currentUser?.country) ? 'MM/DD/YYYY' : 'DD.MM.YYYY'}`;
      }
    }

    return {
      valid: Object.keys(stepErrors).length === 0,
      errors: stepErrors
    };
  };

  const validateStep = (stepNumber) => {
    const { valid, errors: stepErrors } = checkStepFields(stepNumber);
    if (!valid) {
      setErrors(prev => ({ ...prev, ...stepErrors }));
    }
    return valid;
  };

  const isStepValid = () => checkStepFields(step).valid;

  const goToNextStep = () => {
    if (validateStep(step)) {
      setStep(step + 1);
    }
  };

  const handleSubmit = async () => {
    const stepsOrder = [1, 2, 3];
    for (const stepNumber of stepsOrder) {
      if (!validateStep(stepNumber)) {
        setStep(stepNumber);
        return;
      }
    }

    const birthDateIso = parseDisplayDate(formData.birth_date, formData.country || currentUser?.country);
    const startDateIso = parseDisplayDate(formData.start_date, formData.country || currentUser?.country);

    if (!birthDateIso || !startDateIso) {
      // Ar trebui deja prins de validare, dar ieșim defensiv
      return;
    }

    setLoading(true);
    try {
      let dietary_preferences = [];
      if (formData.is_vegetarian) dietary_preferences.push('vegetarian');
      if (formData.is_vegan) dietary_preferences.push('vegan');

      const age = calculateAge();

      await localApi.auth.updateProfile({
        birth_date: birthDateIso,
        current_weight: parseFloat(formData.current_weight),
        target_weight: parseFloat(formData.target_weight),
        height: parseFloat(formData.height),
        age: age,
        gender: formData.gender,
        activity_level: formData.activity_level || 'moderate',
        start_date: startDateIso,
        dietary_preferences: dietary_preferences.join(','),
        allergies: formData.allergies.join(','),
        profile_picture: formData.profile_picture,
        country: formData.country,
        city: formData.city
      });

      navigate(createPageUrl("Dashboard"));
    } catch (error) {
      console.error("Onboarding error:", error);
      alert(language === 'ro' ? 'A apărut o eroare. Te rugăm să încerci din nou.' : 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      title: language === 'ro' ? 'Informații de bază' : 'Basic Information',
      description: language === 'ro' ? 'Datele tale personale și obiective' : "Your personal data and goals"
    },
    {
      title: language === 'ro' ? 'Preferințe alimentare' : 'Food Preferences',
      description: language === 'ro' ? 'Personalizează meniurile tale' : 'Customize your menus'
    },
    {
      title: language === 'ro' ? 'Confirmă și începe' : 'Review & Start',
      description: language === 'ro' ? 'Verifică datele și pornește programul' : 'Review data and start program'
    }
  ];

  const calculateBMI = () => {
    if (!formData.current_weight || !formData.height) return null;
    const heightInMeters = parseFloat(formData.height) / 100;
    const weight = parseFloat(formData.current_weight);
    return (weight / (heightInMeters * heightInMeters)).toFixed(1);
  };

  const calculateAge = () => {
    const iso = parseDisplayDate(formData.birth_date, formData.country || currentUser?.country);
    if (!iso) return 0;
    const today = new Date();
    const birthDate = new Date(iso);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const calculateTDEE = () => {
    const iso = parseDisplayDate(formData.birth_date, formData.country || currentUser?.country);
    if (!formData.current_weight || !formData.height || !iso || !formData.gender) return 0;

    const weight = parseFloat(formData.current_weight);
    const height = parseFloat(formData.height);
    const age = calculateAge();

    let bmr;
    if (formData.gender === 'male') {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }

    // Folosim un multiplier moderat ca default
    const multiplier = 1.55;
    return Math.round(bmr * multiplier);
  };

  const handleSkip = () => {
    console.log('⏭️ SKIP onboarding - navigare la DailyPlan');
    navigate(createPageUrl("DailyPlan"));
  };

  return (
    <div className="min-h-screen bg-grouped px-4 sm:px-6 pt-[max(16px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl mx-auto space-y-6"
      >
        {/* Top bar: Back & Skip */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate(createPageUrl("DailyPlan"))}
            className="min-h-11 px-2 -ml-2 text-sm font-medium text-tint-text hover:opacity-80 inline-flex items-center gap-1 transition-opacity min-w-0 truncate"
          >
            <span aria-hidden="true">←</span>
            <span className="truncate">{language === 'ro' ? 'Înapoi' : 'Back'}</span>
          </button>

          <button
            type="button"
            onClick={handleSkip}
            className="min-h-11 px-2 -mr-2 text-sm font-medium text-label-2 hover:text-tint-text inline-flex items-center gap-1 transition-colors shrink-0"
          >
            <span>{language === 'ro' ? 'Sari peste' : 'Skip'}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-tint-soft rounded-full flex items-center justify-center mx-auto" aria-hidden="true">
            <TrendingDown className="w-8 h-8 text-tint" strokeWidth={1.75} />
          </div>
          <h1 className="text-3xl font-bold text-label">
            {language === 'ro' ? 'Bine ai venit!' : 'Welcome!'}
          </h1>
          <p className="text-base text-label-2">
            {language === 'ro'
              ? 'Hai să-ți configurăm profilul pentru Fast Metabolism Diet'
              : "Let's set up your Fast Metabolism Diet profile"}
          </p>

          {currentUser?.role === 'admin' && (
            <div className="pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate(createPageUrl("Admin"))}
                className="inline-flex items-center gap-2"
              >
                <Shield className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{language === 'ro' ? 'Panou Admin' : 'Admin Panel'}</span>
              </Button>
            </div>
          )}
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center" aria-label={`${language === 'ro' ? 'Pasul' : 'Step'} ${step} / ${steps.length}`}>
          {steps.map((s, index) => (
            <div key={index} className="flex items-center">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                step >= index + 1
                  ? 'bg-tint-fill text-white'
                  : 'bg-fill text-label-2'
              }`}>
                {step > index + 1 ? <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" /> : index + 1}
              </div>
              {index < steps.length - 1 && (
                <div className={`w-12 sm:w-20 h-0.5 mx-2 transition-colors ${
                  step > index + 1 ? 'bg-tint' : 'bg-separator'
                }`} />
              )}
            </div>
          ))}
        </div>

        <Card className="bg-cell rounded-[22px]">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-xl font-bold text-label">
              <span className="text-tint-text">
                {language === 'ro' ? 'Pasul' : 'Step'} {step}:
              </span>{' '}
              {steps[step - 1].title}
            </CardTitle>
            <p className="text-sm text-label-2">
              {steps[step - 1].description}
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            {step === 1 && (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                {/* Profile Picture Upload */}
                <div className="space-y-2">
                  <Label htmlFor="profile-picture" className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    {language === 'ro' ? 'Poză de profil (opțional)' : 'Profile Picture (optional)'}
                  </Label>
                  <div className="flex items-center gap-4 min-w-0">
                    {imagePreview ? (
                      <div className="relative shrink-0">
                        <img
                          src={imagePreview}
                          alt="Profile preview"
                          width={80}
                          height={80}
                          className="w-20 h-20 rounded-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={removeImage}
                          aria-label={language === 'ro' ? 'Șterge poza' : 'Remove photo'}
                          className="absolute -top-3 -right-3 w-11 h-11 flex items-center justify-center rounded-full"
                        >
                          <span className="w-7 h-7 bg-destructive text-white rounded-full flex items-center justify-center">
                            <X className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                          </span>
                        </button>
                      </div>
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-fill flex items-center justify-center shrink-0" aria-hidden="true">
                        <Camera className="w-7 h-7 text-label-2" strokeWidth={1.75} />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <input
                        type="file"
                        id="profile-picture"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <div className="space-y-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => document.getElementById('profile-picture').click()}
                          className="w-full"
                        >
                          <Upload className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          {language === 'ro' ? 'Încarcă poză' : 'Upload Photo'}
                        </Button>
                        <p className="text-footnote text-label-2">
                          {language === 'ro' ? 'Din galerie sau cameră' : 'From gallery or camera'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="onb-birth-date" className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Data de naștere *' : 'Date of Birth *'}
                    </Label>
                    <Input
                      id="onb-birth-date"
                      type="text"
                      inputMode="numeric"
                      value={formData.birth_date}
                      onChange={(e) => setField("birth_date", e.target.value)}
                      placeholder={isUSCountry(formData.country || currentUser?.country) ? "MM/DD/YYYY" : "DD.MM.YYYY"}
                    />
                    {errors.birth_date && <p className="text-footnote text-sys-red">{errors.birth_date}</p>}
                  </div>

                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="onb-gender" className="flex items-center gap-2">
                      <User className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Sexul *' : 'Gender *'}
                    </Label>
                    <Select value={formData.gender} onValueChange={(value) => setField("gender", value)}>
                      <SelectTrigger id="onb-gender">
                        <SelectValue placeholder={language === 'ro' ? 'Selectează' : 'Select'} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="female">{language === 'ro' ? 'Feminin' : 'Female'}</SelectItem>
                        <SelectItem value="male">{language === 'ro' ? 'Masculin' : 'Male'}</SelectItem>
                        <SelectItem value="other">{language === 'ro' ? 'Altul' : 'Other'}</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.gender && <p className="text-footnote text-sys-red">{errors.gender}</p>}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="onb-current-weight" className="flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Greutatea actuală (kg) *' : 'Current Weight (kg) *'}
                    </Label>
                    <Input
                      id="onb-current-weight"
                      type="number"
                      step="0.1"
                      value={formData.current_weight}
                      onChange={(e) => setField("current_weight", e.target.value)}
                      placeholder="75.5"
                    />
                    {errors.current_weight && <p className="text-footnote text-sys-red">{errors.current_weight}</p>}
                  </div>

                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="onb-target-weight" className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      {language === 'ro' ? 'Greutatea țintă (kg) *' : 'Target Weight (kg) *'}
                    </Label>
                    <Input
                      id="onb-target-weight"
                      type="number"
                      step="0.1"
                      value={formData.target_weight}
                      onChange={(e) => setField("target_weight", e.target.value)}
                      placeholder="65.0"
                    />
                    {errors.target_weight && <p className="text-footnote text-sys-red">{errors.target_weight}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="onb-height" className="flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    {language === 'ro' ? 'Înălțimea (cm) *' : 'Height (cm) *'}
                  </Label>
                  <Input
                    id="onb-height"
                    type="number"
                    value={formData.height}
                    onChange={(e) => setField("height", e.target.value)}
                    placeholder="165"
                  />
                  {errors.height && <p className="text-footnote text-sys-red">{errors.height}</p>}
                </div>

                {/* ȚARĂ + ORAȘ */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="onb-country" className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      <span>{language === 'ro' ? 'Țara' : 'Country'}</span>
                    </Label>
                    <Select
                      value={formData.country}
                      onValueChange={(value) => {
                        setField("country", value);
                        setField("city", '');
                        setCities(countries[value] || []);
                      }}
                    >
                      <SelectTrigger id="onb-country">
                        <SelectValue placeholder={language === 'ro' ? 'Selectează țara' : 'Select country'} />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(countries).map(country => (
                          <SelectItem key={country} value={country}>{country}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.country && <p className="text-footnote text-sys-red">{errors.country}</p>}
                  </div>

                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="onb-city" className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                      <span>{language === 'ro' ? 'Orașul' : 'City'}</span>
                    </Label>
                    <Select
                      value={formData.city}
                      onValueChange={(value) => setField("city", value)}
                      disabled={!formData.country}
                    >
                      <SelectTrigger id="onb-city">
                        <SelectValue placeholder={language === 'ro' ? 'Selectează orașul' : 'Select city'} />
                      </SelectTrigger>
                      <SelectContent>
                        {cities.map(city => (
                          <SelectItem key={city} value={city}>{city}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.city && <p className="text-footnote text-sys-red">{errors.city}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="ios-section-header px-1">
                    {language === 'ro' ? 'Preferințe alimentare' : 'Dietary Preferences'}
                  </div>
                  <div className="rounded-[14px] bg-grouped overflow-hidden divide-y divide-separator">
                    <label htmlFor="vegetarian" className="flex items-center gap-3 px-4 py-3.5 min-h-[56px] cursor-pointer">
                      <Checkbox
                        id="vegetarian"
                        aria-label="Vegetarian"
                        checked={formData.is_vegetarian}
                        onCheckedChange={(checked) => {
                          setFormData(prev => ({
                            ...prev,
                            is_vegetarian: Boolean(checked),
                            is_vegan: checked ? prev.is_vegan : false
                          }));
                          setErrors(prev => ({ ...prev, is_vegetarian: undefined }));
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-base font-semibold text-label">
                          {language === 'ro' ? 'Vegetarian' : 'Vegetarian'}
                        </div>
                        <div className="text-sm text-label-2">
                          {language === 'ro' ? 'Nu consumă carne sau pește' : 'No meat or fish'}
                        </div>
                      </div>
                    </label>

                    <label htmlFor="vegan" className="flex items-center gap-3 px-4 py-3.5 min-h-[56px] cursor-pointer">
                      <Checkbox
                        id="vegan"
                        aria-label="Vegan"
                        checked={formData.is_vegan}
                        onCheckedChange={(checked) => {
                          setFormData(prev => ({
                            ...prev,
                            is_vegan: Boolean(checked),
                            is_vegetarian: checked ? true : prev.is_vegetarian
                          }));
                          setErrors(prev => ({ ...prev, is_vegan: undefined }));
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-base font-semibold text-label">
                          {language === 'ro' ? 'Vegan' : 'Vegan'}
                        </div>
                        <div className="text-sm text-label-2">
                          {language === 'ro' ? 'Nu consumă produse de origine animală' : 'No animal products'}
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="onb-start-date" className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    {language === 'ro' ? 'Data de început *' : 'Start Date *'}
                  </Label>
                  <Input
                    id="onb-start-date"
                    type="text"
                    inputMode="numeric"
                    value={formData.start_date}
                    onChange={(e) => setField("start_date", e.target.value)}
                    placeholder={isUSCountry(formData.country || currentUser?.country) ? "MM/DD/YYYY" : "DD.MM.YYYY"}
                  />
                  {errors.start_date && <p className="text-footnote text-sys-red">{errors.start_date}</p>}
                  <p className="text-footnote text-label-2">
                    {language === 'ro'
                      ? 'Data când începi programul de 28 de zile'
                      : 'The date when you start the 28-day program'}
                  </p>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="bg-grouped rounded-[14px] p-4 space-y-1.5">
                  <p className="text-sm font-semibold text-label flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-sys-orange shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>{language === 'ro' ? 'Notă despre filtrare' : 'Filtering note'}</span>
                  </p>
                  <p className="text-sm text-label-2">
                    {language === 'ro'
                      ? 'Dacă selectezi Vegetarian sau Vegan, aplicația va filtra complet rețetele cu carne, pește sau pasăre și îți va arăta doar rețete compatibile.'
                      : 'If you select Vegetarian or Vegan, the app will filter out meat, fish, and poultry recipes and show only compatible recipes.'}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="ios-section-header px-1 flex items-center gap-1.5">
                    <Leaf className="w-3.5 h-3.5 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    <span>{language === 'ro' ? 'Tipul de dietă' : 'Diet Type'}</span>
                  </div>
                  <div className="rounded-[14px] bg-grouped overflow-hidden divide-y divide-separator">
                    <label htmlFor="vegetarian" className="flex items-start gap-3 px-4 py-3.5 min-h-[56px] cursor-pointer">
                      <Checkbox
                        id="vegetarian"
                        aria-label="Vegetarian"
                        className="mt-0.5"
                        checked={formData.is_vegetarian}
                        onCheckedChange={(checked) => {
                          setFormData(prev => ({
                            ...prev,
                            is_vegetarian: Boolean(checked),
                            is_vegan: checked ? prev.is_vegan : false
                          }));
                          setErrors(prev => ({ ...prev, is_vegetarian: undefined }));
                        }}
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="text-base font-semibold text-label">
                          {language === 'ro' ? 'Vegetarian' : 'Vegetarian'}
                        </div>
                        <div className="text-sm text-label-2">
                          {language === 'ro' ? 'Fără carne, pește sau pasăre' : 'No meat, fish, or poultry'}
                        </div>
                        <div className="text-footnote font-medium text-tint-text inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>{language === 'ro' ? '100% fără produse animale cu carne' : '100% no animal meat products'}</span>
                        </div>
                      </div>
                    </label>

                    <label htmlFor="vegan" className="flex items-start gap-3 px-4 py-3.5 min-h-[56px] cursor-pointer">
                      <Checkbox
                        id="vegan"
                        aria-label="Vegan"
                        className="mt-0.5"
                        checked={formData.is_vegan}
                        onCheckedChange={(checked) => {
                          setFormData(prev => ({
                            ...prev,
                            is_vegan: Boolean(checked),
                            is_vegetarian: checked ? true : prev.is_vegetarian
                          }));
                          setErrors(prev => ({ ...prev, is_vegan: undefined }));
                        }}
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="text-base font-semibold text-label">
                          {language === 'ro' ? 'Vegan' : 'Vegan'}
                        </div>
                        <div className="text-sm text-label-2">
                          {language === 'ro' ? 'Fără produse de origine animală' : 'No animal products'}
                        </div>
                        <div className="text-footnote font-medium text-tint-text inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>{language === 'ro' ? '100% fără ouă, lactate, miere, carne, pește' : '100% no eggs, dairy, honey, meat, fish'}</span>
                        </div>
                      </div>
                    </label>
                  </div>

                  {!formData.is_vegetarian && !formData.is_vegan && (
                    <p className="text-footnote text-label-2 px-1 pt-1">
                      {language === 'ro'
                        ? 'Fără restricții selectate — vei vedea toate rețetele, inclusiv cele cu carne, pește și pasăre.'
                        : 'No restrictions selected — you will see all recipes, including meat, fish, and poultry.'}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5">
                  <Label className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-sys-red" strokeWidth={1.75} aria-hidden="true" />
                    {language === 'ro' ? 'Alergii alimentare' : 'Food Allergies'}
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {allergenOptions.map((allergen) => {
                      const selected = formData.allergies.includes(allergen);
                      return (
                        <button
                          key={allergen}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleAllergenToggle(allergen)}
                          className={`min-h-11 px-4 rounded-full text-sm font-medium transition-colors ${
                            selected
                              ? 'bg-destructive text-white'
                              : 'bg-fill text-label hover:bg-fill-2'
                          }`}
                        >
                          {language === 'ro' ? allergenTranslations[allergen] : allergen}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="onb-favorites" className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    {language === 'ro' ? 'Alimente și ingrediente favorite' : 'Favorite Foods & Ingredients'}
                  </Label>
                  <Input
                    id="onb-favorites"
                    value={formData.favorite_foods}
                    onChange={(e) => setField("favorite_foods", e.target.value)}
                    placeholder={language === 'ro' ? 'Ex: pui, avocado, spanac, quinoa…' : 'Ex: chicken, avocado, spinach, quinoa…'}
                  />
                  <p className="text-footnote text-label-2">
                    {language === 'ro'
                      ? 'Separă cu virgulă. Vom prioritiza rețete cu aceste ingrediente.'
                      : 'Separate with commas. We\'ll prioritize recipes with these ingredients.'}
                  </p>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <div className="ios-section-header px-1 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    <span>{language === 'ro' ? 'Rezumatul profilului tău' : 'Your Profile Summary'}</span>
                  </div>

                  <div className="rounded-[14px] bg-grouped overflow-hidden divide-y divide-separator">
                    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-11">
                      <span className="text-sm text-label-2">{language === 'ro' ? 'Nume' : 'Name'}</span>
                      <span className="text-base font-medium text-label truncate">
                        {currentUser?.first_name && currentUser?.last_name
                          ? `${currentUser.first_name} ${currentUser.last_name}`
                          : currentUser?.name || currentUser?.email || "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-11">
                      <span className="text-sm text-label-2">{language === 'ro' ? 'Vârstă' : 'Age'}</span>
                      <span className="text-base font-medium text-label">{formData.age} {language === 'ro' ? 'ani' : 'years'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-11">
                      <span className="text-sm text-label-2">{language === 'ro' ? 'Greutate actuală' : 'Current Weight'}</span>
                      <span className="text-base font-semibold text-label">{formData.current_weight} kg</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-11">
                      <span className="text-sm text-label-2">{language === 'ro' ? 'Greutate țintă' : 'Target Weight'}</span>
                      <span className="text-base font-semibold text-tint-text">{formData.target_weight} kg</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-11">
                      <span className="text-sm text-label-2">{language === 'ro' ? 'Înălțime' : 'Height'}</span>
                      <span className="text-base font-medium text-label">{formData.height} cm</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-11">
                      <span className="text-sm text-label-2">IMC</span>
                      <span className="text-base font-medium text-label">{calculateBMI() || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-11">
                      <span className="text-sm text-label-2">{language === 'ro' ? 'Activitate' : 'Activity'}</span>
                      <span className="text-base font-medium text-label text-right">
                        {(activityLevels[formData.activity_level]?.name?.[language]) || activityLevels.moderate.name[language]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-11">
                      <span className="text-sm text-label-2">TDEE</span>
                      <span className="text-base font-medium text-tint-text">~{calculateTDEE()} {language === 'ro' ? 'kcal/zi' : 'kcal/day'}</span>
                    </div>
                  </div>

                  {(formData.is_vegetarian || formData.is_vegan || formData.allergies.length > 0) && (
                    <div className="pt-2 space-y-2">
                      <div className="text-footnote text-label-2 px-1">
                        {language === 'ro' ? 'Preferințe alimentare' : 'Food Preferences'}
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {formData.is_vegan && (
                          <Badge className="bg-tint-soft text-tint-text border-0">Vegan</Badge>
                        )}
                        {formData.is_vegetarian && !formData.is_vegan && (
                          <Badge className="bg-tint-soft text-tint-text border-0">
                            {language === 'ro' ? 'Vegetarian' : 'Vegetarian'}
                          </Badge>
                        )}
                        {formData.allergies.map(allergy => (
                          <Badge key={allergy} className="bg-fill text-sys-red border-0">
                            {language === 'ro' ? 'Fără' : 'No'} {allergenTranslations[allergy] || allergy}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {formData.favorite_foods && (
                    <div className="pt-2 px-1">
                      <div className="text-footnote text-label-2">{language === 'ro' ? 'Alimente favorite' : 'Favorite Foods'}</div>
                      <div className="text-sm text-label">{formData.favorite_foods}</div>
                    </div>
                  )}
                </div>

                <div className="bg-grouped rounded-[14px] p-4 space-y-2.5">
                  <h4 className="text-base font-semibold text-label flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-tint" strokeWidth={1.75} aria-hidden="true" />
                    <span>{language === 'ro' ? 'Ce urmează?' : 'What\'s Next?'}</span>
                  </h4>
                  <ul className="space-y-2 text-sm text-label-2">
                    <li className="flex items-start gap-2"><Check className="w-4 h-4 text-tint shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" /> <span>{language === 'ro' ? 'Începi cu 30 de zile de acces gratuit (perioadă de probă)' : 'Start with 30 days free trial access'}</span></li>
                    <li className="flex items-start gap-2"><Check className="w-4 h-4 text-tint shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" /> <span>{language === 'ro' ? 'Program personalizat de 28 de zile, adaptat preferințelor tale' : '28-day personalized program adapted to your preferences'}</span></li>
                    <li className="flex items-start gap-2"><Check className="w-4 h-4 text-tint shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" /> <span>{language === 'ro' ? 'Rețete pentru fiecare fază' : 'Recipes for each phase'}</span></li>
                    <li className="flex items-start gap-2"><Check className="w-4 h-4 text-tint shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" /> <span>{language === 'ro' ? 'Monitorizare completă: greutate, mese, apă, exerciții' : 'Complete tracking: weight, meals, water, exercise'}</span></li>
                  </ul>
                </div>
              </motion.div>
            )}
          </CardContent>

          <div className="flex gap-3 p-4 sm:p-5 border-t border-separator">
            {step > 1 && (
              <Button
                variant="secondary"
                onClick={() => setStep(step - 1)}
                className="flex-1"
              >
                {language === 'ro' ? 'Înapoi' : 'Back'}
              </Button>
            )}
            {step < 3 ? (
              <Button
                onClick={goToNextStep}
                disabled={!isStepValid()}
                className="flex-1"
              >
                {language === 'ro' ? 'Continuă' : 'Continue'}
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1"
              >
                <Rocket className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {loading
                    ? (language === 'ro' ? 'Se salvează…' : 'Saving…')
                    : (language === 'ro' ? 'Începe Programul' : 'Start Program')}
                </span>
              </Button>
            )}
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
