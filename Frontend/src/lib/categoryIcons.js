import {
  Baby,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Dog,
  Shirt,
  Smartphone,
  Sofa,
  Tag,
  Tv,
  Wrench,
} from 'lucide-react'

const CATEGORY_ICONS = {
  Baby,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Dog,
  Shirt,
  Smartphone,
  Sofa,
  Tv,
  Wrench,
}

export function getCategoryIcon(iconName) {
  return CATEGORY_ICONS[iconName] || Tag
}
