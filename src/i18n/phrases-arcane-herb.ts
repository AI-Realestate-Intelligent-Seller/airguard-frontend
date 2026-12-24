/*
 * Arcane Herb on the products page's ring in Spanish and Arabic, keyed by the English text as in the
 * other phrase lists. Blend names and herbs stay as printed on the packs.
 * Drafted in-house: to be checked by native speakers before launch.
 */
import { ringBlends } from "@/data/arcane-herb-ring";
import { ringPhrases } from "./phrases-king-hydrogen";

export const ARCANE_HERB_PHRASES: Record<"es" | "ar", Record<string, string>> = {
  es: {
    ...ringPhrases(ringBlends, (name) => `Ver ${name} en 3D`, "Mezcla", "Detalles de", "Vista 3D. Pulsa Escape para volver."),
    "Arcane Herb blends. Use the arrow keys or swipe to change blend.": "Mezclas Arcane Herb. Usa las flechas o desliza para cambiar de mezcla.",
    "3D model of the selected Arcane Herb pack. Drag or use the arrow keys to turn it.": "Modelo 3D del paquete Arcane Herb elegido. Arrastra o usa las flechas del teclado para girarlo.",
    "Herbal blend · 7 sachets": "Mezcla de hierbas · 7 sobres",
    "An Arcane Herb botanical tea blend inspired by traditional Chinese formulas, in seven resealable sachets for steeping.": "Una mezcla botánica de té Arcane Herb inspirada en fórmulas tradicionales chinas, en siete sobres resellables para infusionar.",
    "Herbs in this blend": "Hierbas de esta mezcla",
    "How to prepare it": "Cómo prepararla",
    "Steep one sachet in 12 oz (350 ml) of hot water for 30 minutes.": "Infusiona un sobre en 350 ml (12 oz) de agua caliente durante 30 minutos.",
    "These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.": "Estas afirmaciones no han sido evaluadas por la Administración de Alimentos y Medicamentos (FDA). Este producto no está destinado a diagnosticar, tratar, curar ni prevenir ninguna enfermedad.",
    "Ask about this blend": "Consultar sobre esta mezcla",
    "Label": "Etiqueta",
    "Resealable top": "Cierre resellable",
  },
  ar: {
    ...ringPhrases(ringBlends, (name) => `اعرض ${name} ثلاثي الأبعاد`, "الخلطة", "تفاصيل", "عرض ثلاثي الأبعاد. اضغط Escape للعودة."),
    "Arcane Herb blends. Use the arrow keys or swipe to change blend.": "خلطات Arcane Herb. استخدم مفاتيح الأسهم أو اسحب لتغيير الخلطة.",
    "3D model of the selected Arcane Herb pack. Drag or use the arrow keys to turn it.": "نموذج ثلاثي الأبعاد لعبوة Arcane Herb المختارة. اسحب أو استخدم مفاتيح الأسهم لتدويرها.",
    "Herbal blend · 7 sachets": "خلطة أعشاب · 7 أكياس",
    "An Arcane Herb botanical tea blend inspired by traditional Chinese formulas, in seven resealable sachets for steeping.": "خلطة شاي نباتية من Arcane Herb مستوحاة من الوصفات الصينية التقليدية، في سبعة أكياس قابلة لإعادة الإغلاق للنقع.",
    "Herbs in this blend": "أعشاب هذه الخلطة",
    "How to prepare it": "طريقة التحضير",
    "Steep one sachet in 12 oz (350 ml) of hot water for 30 minutes.": "انقع كيسًا واحدًا في 350 مل (12 أونصة) من الماء الساخن لمدة 30 دقيقة.",
    "These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.": "لم تخضع هذه العبارات لتقييم إدارة الغذاء والدواء الأمريكية. هذا المنتج غير مخصص لتشخيص أي مرض أو علاجه أو الشفاء منه أو الوقاية منه.",
    "Ask about this blend": "اسأل عن هذه الخلطة",
    "Label": "الملصق",
    "Resealable top": "إغلاق قابل للفتح وإعادة الغلق",
  },
};
