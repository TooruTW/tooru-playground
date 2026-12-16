import { typography } from "../typography.js";

export const primitive = {
  // ===== 字體系統 =====
  fontFamily: typography.fontFamily,
  fontSize: typography.fontSize,
  lineHeight: typography.lineHeight,
  // ===== radius 系統 =====
  borderRadius: {
    small: "6px",
    medium: "8px",
    large: "12px",
  },
};

export const semantic = {
  // ===== 基本色 =====
  basic: {
    white: "#ffffff",
    black: "#000000",
    lightBlack: "#333333",
    lightGray: "#EAF0F0",
  },

  // ===== 主色系統 =====
  color01: {
    100: "#E8F3F0",
    200: "#88D5C3",
    300: "#58BEA5",
    400: "#26A385",
    500: "#167E66",
    600: "#116854",
    700: "#0A4E3E",
    800: "#08372C",
    900: "#1E322F",
  },
  color02: {
    900: "#783816",
    800: "#954217",
    700: "#BB5313",
    600: "#E16E15",
    500: "#F0881F",
    400: "#F3A344",
    300: "#F8C679",
    200: "#FBDEAD",
    100: "#FDF0D7",
  },
  color03: {
    900: "#275A74",
    500: "#317191",
    100: "#EAF0F7",
  },
  color04: {
    900: "#F16400",
    500: "#FF8610",
    100: "#FFF3E8",
  },

  gray: {
    900: "#212529",
    800: "#343A40",
    700: "#495057",
    600: "#6C757D",
    500: "#ADB5BD",
    400: "#CED4DA",
    300: "#DEE2E6",
    200: "#E9ECEF",
    100: "#F8F9FA",
  },

  // ===== 狀態顏色 =====
  link: {
    color: "#006AF5",
  },
  success: {
    color: "#1A844A",
    hoverColor: "#2B9E5A",
  },
  danger: {
    color: "#E21D12",
    hoverColor: "#BB2D3B",
  },
  warning: {
    color: "#FFCC00",
    lightColor: "#FFEDED",
  },
  pending: {
    color: "{color04.900}",
  },
  decoColor: {
    activeBar: "#275258",
  },
  analysis: {
    color: "#9850E4",
  },
  border: {
    color: "{gray.300}",
    lightColor: "#0000001A",
  },
  uploadCategory: {
    fruitTreeText: "#FC8452",
    fruitTreeBorder: "#FC8452",
    fruitTreeBackground: "#FFF3EE",
    vegetableText: "#46C07C",
    vegetableBorder: "#11BA5C",
    vegetableBackground: "#ECF9F2",
    specialText: "#CE5CFB",
    specialBorder: "#CE5CFB",
    specialBackground: "#FBEFFF",
  },
  placeStatus: {
    success: "{success.color}",
    warning: "{color04.900}",
    danger: "{danger.color}",
  },

  // ===== 顏色方案 =====
  colorScheme: {
    light: {
      primary: {
        color: "{color01.500}",
        contrastColor: "{basic.white}",
        hoverColor: "#224F54",
        activeColor: "{color01.600}",
        midColor: "{color01.400}",
      },
      text: {
        color: "{gray.800}",
        contrastColor: "{basic.white}",
        secondaryColor: "{gray.600}",
        blackColor: "{basic.black}",
        muteColor: "{gray.400}",
        tooltipColor: "{basic.lightBlack}",
      },
      borderColor: {
        primary: "{gray.300}",
        secondary: "{gray.200}",
      },
      separateColor: {
        primary: "{gray.400}",
      },
      backgroundColor: {
        primary: "{gray.200}",
        secondary: "{gray.100}",
        third: "{gray.100}",
        nav: "{color02.900}",
        headerDeco: "{color03.500}",
      },
      accordionContent: {
        activeBackground: "#E8F3F0",
        hoverBackground: "{gray.200}",
      },
      carouselColor: {
        backgroundFirst: "{color01.100}",
        onsurfaceFirst: "#CDE8E7",
        iconColorFirst: "{color01.500}",
        backgroundSecond: "{color04.100}",
        onsurfaceSecond: "#FAE9D7",
        iconColorSecond: "{color04.500}",
        backgroundThird: "#E8EEF4CC",
        onsurfaceThird: "#DBE4EC",
        iconColorThird: "{color03.500}",
        mainTextColor: "{basic.black}",
        subTextColor: "{gray.600}",
        titleTextColor: "{gray.700}",
        iconInfoColor: "{gray.600}",
      },
      chartColor: {
        primaryLine: "{color01.500}",
        secondaryLine: "{color04.500}",
        primaryLabel: "{basic.black}",
        textPrimary: "{basic.lightBlack}",
        axisPrimary: "{gray.600}",
      },
    },
  },

  // ===== 焦點樣式 =====
  focusRing: {
    width: "2px",
    style: "solid",
    color: "{gray.500}",
    offset: "2px",
  },
  // ===== 陰影樣式 =====
  shadow: {
    level1: "0 4px 17px rgba(156, 161, 186, 0.25)",
  },
};
