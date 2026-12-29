"use client";

import {
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  MoreHorizontal,
  Briefcase,
  Gift,
  Laptop,
  TrendingUp,
  PlusCircle,
  Banknote,
  Landmark,
  Smartphone,
  Wallet,
  Tag,
  ArrowLeftRight,
} from "lucide-react";

const ICON_MAP = {
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  MoreHorizontal,
  Briefcase,
  Gift,
  Laptop,
  TrendingUp,
  PlusCircle,
  Banknote,
  Landmark,
  Smartphone,
  Wallet,
  Tag,
  ArrowLeftRight,
};

export function CategoryIcon({ name, size = 18, className = "", style = {} }) {
  const Icon = ICON_MAP[name] || Tag;
  return <Icon size={size} strokeWidth={1.75} className={className} style={style} />;
}
