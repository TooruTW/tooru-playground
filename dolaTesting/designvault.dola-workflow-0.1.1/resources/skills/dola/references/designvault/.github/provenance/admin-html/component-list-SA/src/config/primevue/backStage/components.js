export const components = {
  // ===== Accordion 樣式 =====
  accordion: {
    colorScheme: {
      light: {
        header: {
          color: "{gray.700}",
          hoverBackground: "{gray.200}",
          activeBackground: "{primary.color}",
          activeHoverBackground: "{primary.hoverColor}",
          activeColor: "{primary.contrastColor}",
          activeHoverColor: "{primary.contrastColor}",
          borderRadius: "{borderRadius.small}",
        },
        panel: {
          borderColor: "transparent",
          borderWidth: "0px",
        },
        content: {
          padding: "0px",
          color: "{gray.700}",
        },
      },
    },
    header: {
      toggleIcon: {
        activeColor: "{primary.contrastColor}",
      },
      lastActive: {
        bottomBorderRadius: "{borderRadius.small}",
      },
    },
  },

  // ===== 按鈕樣式 =====
  button: {
    colorScheme: {
      light: {
        root: {
          borderRadius: "{borderRadius.small}",
          paddingX: "12px",
          paddingY: "8px",
          gap: "4px",
          sm: {
            paddingX: "8px",
            paddingY: "4px",
            fontSize: "0.875rem",
          },
          primary: {
            background: "{primary.color}",
            hoverBackground: "{primary.hoverColor}",
            activeBackground: "{primary.activeColor}",
            borderColor: "{primary.color}",
            color: "{text.contrastColor}",
            hoverColor: "{text.contrastColor}",
            activeColor: "{text.contrastColor}",
          },
          secondary: {
            background: "{gray.600}",
            hoverBackground: "{gray.700}",
            color: "{text.contrastColor}",
            hoverColor: "{text.contrastColor}",
            activeColor: "{text.contrastColor}",
            borderColor: "{gray.600}",
            hoverBorderColor: "{gray.700}",
          },
          danger: {
            background: "{danger.color}",
            hoverBackground: "{danger.hoverColor}",
            color: "{text.contrastColor}",
            borderColor: "{danger.color}",
            hoverBorderColor: "{danger.hoverColor}",
            activeBorderColor: "{danger.activeColor}",
            hoverColor: "{text.contrastColor}",
            activeColor: "{text.contrastColor}",
          },
          help: {
            background: "transparent",
            hoverBackground: "{gray.200}",
            activeBackground: "{gray.300}",
            borderColor: "transparent",
            hoverBorderColor: "transparent",
            activeBorderColor: "transparent",
            color: "{color01.500}",
            hoverColor: "{color01.500}",
            activeColor: "{color01.600}",
          },
          info: {
            background: "{color03.500}",
            hoverBackground: "{color03.900}",
            activeBackground: "{color03.900}",
            borderColor: "{color03.500}",
            hoverBorderColor: "{color03.900}",
            activeBorderColor: "{color03.900}",
          },
          success: {
            background: "{success.color}",
            hoverBackground: "{success.hoverColor}",
            color: "{text.contrastColor}",
            borderColor: "{success.color}",
            hoverBorderColor: "{success.hoverColor}",
            activeBorderColor: "{success.activeColor}",
            hoverColor: "{text.contrastColor}",
            activeColor: "{text.contrastColor}",
          },
        },
        outlined: {
          primary: {
            hoverBackground: "{primary.50}",
            activeBackground: "{primary.100}",
            borderColor: "{primary.color}",
            color: "{primary.color}",
          },
          secondary: {
            borderColor: "{gray.600}",
            color: "{gray.600}",
            hoverBackground: "{gray.100}",
            activeBackground: "{gray.200}",
          },
          danger: {
            borderColor: "{danger.color}",
            color: "{danger.color}",
          },
        },
        text: {
          primary: {
            hoverBackground: "{primary.hoverColor}",
          },
          help: {
            color: "{color01.500}",
            hoverColor: "{color01.500}",
            activeColor: "{color01.600}",
          },
        },
      },
    },
  },

  // ===== 卡片樣式 =====
  card: {
    root: {
      shadow: "{shadow.level1}",
    },
    body: {
      padding: "1rem",
    },
  },

  // ===== 麵包屑樣式 =====
  breadcrumb: {
    colorScheme: {
      light: {
        root: {
          background: "transparent",
          padding: "0px",
        },
        item: {
          color: "{text.contrastColor}",
        },
      },
    },
  },

  // ===== Tab 樣式 =====
  tabs: {
    tab: {
      activeBackground: "{primary.color}",
      activeColor: "{primary.contrastColor}",
      hoverBackground: "{primary.hoverColor}",
      hoverColor: "{primary.contrastColor}",
      borderRadius: "{borderRadius.medium}",
    },
    tablist: {
      borderWidth: "0",
    },
    tabpanel: {
      padding: "0px",
      background: "transparent",
    },
    activeBar: {
      background: "transparent",
      height: "0.25rem",
    },
  },

  // ===== 資料表格樣式 =====
  datatable: {
    header: {
      background: "transparent",
    },
    headerCell: {
      hoverBackground: "{gray.300}",
      selectedBackground: "{gray.300}",
      borderColor: "{gray.100}",
      color: "{basic.black}",
      selectedColor: "{gray.900}",
      background: "{basic.lightGray}",
      padding: "0.5rem ",
      gap: "0.25rem",
    },
    row: {
      color: "{basic.black}",
      stripedBackground: "{gray.100}",
    },
    bodyCell: {
      padding: "10px 8px",
    },
    columnTitle: {
      fontWeight: "700",
    },
    sortIcon: {
      color: "{gray.400}",
      hoverColor: "{gray.500}",
    },
    paginatorBottom: {
      borderWidth: "0px",
    },
    colorScheme: {
      light: {
        row: {
          stripedBackground: "{gray.100}",
        },
      },
    },
    css: () => `
.p-datatable .p-datatable-tbody > tr > td {
  font-weight: 400;
}
`,
  },

  // ===== 分頁樣式 =====
  paginator: {
    root: {
      gap: "0.625rem",
    },
    navButton: {
      selectedBackground: "{primary.color}",
      selectedColor: "{primary.contrastColor}",
      width: "1.375rem",
      height: "1.375rem",
      color: "{gray.700}",
    },
  },

  // ===== 標籤樣式 =====
  tag: {
    icon: {
      size: "7px",
    },
    root: {
      fontSize: "0.875rem",
      padding: "2px 8px",
      fontWeight: "400",
      roundedBorderRadius: "54px",
    },
  },

  // ===== Tree 樣式 =====
  tree: {
    root: {
      background: "transparent",
    },
    node: {
      hoverBackground: "{gray.100}",
      selectedBackground: "{primary.color}",
      selectedHoverBackground: "{primary.hoverColor}",
      color: "{gray.900}",
      selectedColor: "{primary.contrastColor}",
    },
  },

  // ===== Badge 樣式 =====
  badge: {
    root: {
      fontWeight: "700",
      width: "auto",
      height: "1.375rem",
      minWidth: "1.375rem",
      padding: "0 0.35rem",
      borderRadius: "9999px",
    },
    colorScheme: {
      light: {
        primary: {
          background: "#4950571A",
          color: "{gray.700}",
        },
      },
    },
  },
  // ===== Checkbox 樣式 =====
  checkbox: {
    root: {
      width: "1rem",
      height: "1rem",
      checkedBackground: "{color02.900}",
      checkedHoverBackground: "{color02.500}",
      checkedBorderColor: "{color02.900}",
      checkedHoverBorderColor: "{color02.900}",
    },
    icon: {
      size: "10px",
      sm: {
        size: "0.8rem",
      },
    },
  },

  // ===== tooltip 樣式 =====
  tooltip: {
    root: {
      padding: "0.375rem 0.5rem",
    },
    colorScheme: {
      light: {
        root: {
          background: "{basic.white}",
          color: "{basic.black}",
        },
      },
    },
  },

  // ===== Dialog 樣式 =====
  dialog: {
    root: {
      borderRadius: "16px",
    },
    header: {
      padding: "14px 20px",
    },
    content: {
      padding: "20px",
    },
    footer: {
      padding: "12px 20px",
    },
  },

  // ===== InputText 樣式 =====

  inputtext: {
    root: {
      paddingY: "0px",
    },
  },

  // ===== password 樣式 =====
  password: {
    icon: {
      color: "{gray.400}",
    },
    css: ({ dt }) => `
.p-password .p-password-mask-icon:hover,
.p-password .p-password-unmask-icon:hover,
.p-password .p-password-clear-icon:hover {
  color: ${dt("gray.600")};
}
`,
  },
};
