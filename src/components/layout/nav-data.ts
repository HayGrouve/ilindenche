export interface NavLinkItem {
  label: string;
  href: string;
  description?: string;
  /** Another site: opens in a new tab with an external-link icon. */
  external?: boolean;
}

export interface NavDropdownItem {
  id: string;
  label: string;
  items: readonly NavLinkItem[];
}

export interface FooterColumn {
  heading: string;
  links: readonly NavLinkItem[];
}

export const ABOUT_DROPDOWN: NavDropdownItem = {
  id: "za-nas",
  label: "За нас",
  items: [
    {
      label: "Кои сме ние",
      href: "/za-nas/koi-sme-nie",
      description: "Профил и образователна среда на ДГ № 52",
    },
    {
      label: "История",
      href: "/za-nas/istoriya",
      description: "Традиции от основаването до днес",
    },
    {
      label: "Мисия и визия",
      href: "/za-nas/misiya-i-viziya",
      description: "Ценности и цели на педагогическия екип",
    },
    {
      label: "Екип и групи",
      href: "/ekip",
      description: "Ръководство, екип и всички групи",
    },
    {
      label: "Проекти",
      href: "/proekti",
      description: "Общински, национални и европейски проекти",
    },
  ],
};

export const PARENTS_DROPDOWN: NavDropdownItem = {
  id: "za-roditelite",
  label: "За родителите",
  items: [
    {
      label: "Прием",
      href: "/za-roditelite/priem",
      description: "Кандидатстване през системата kg.sofia.bg",
    },
    {
      label: "Документи при постъпване",
      href: "/za-roditelite/dokumenti-pri-postapvane",
      description: "Необходими медицински изследвания и документи",
    },
    {
      label: "Дневен режим",
      href: "/za-roditelite/dneven-rezhim",
      description: "Разписание на деня за Ясла и Детска градина",
    },
    {
      label: "Отсъствия и болест",
      href: "/za-roditelite/otsastviya",
      description: "Бланки за отсъствие и връщане след боледуване",
    },
    {
      label: "Допълнителни дейности",
      href: "/za-roditelite/dopalnitelni-deynosti",
      description: "Допълнителни образователни дейности (ДОД)",
    },
    {
      label: "Подкрепа за личностно развитие",
      href: "/za-roditelite/eplr",
      description: "Логопед, психолог и ресурсен учител (ЕПЛР)",
    },
    {
      label: "Родителски срещи",
      href: "/za-roditelite/roditelski-sreshti",
      description: "График и актуална информация за срещи",
    },
    {
      label: "Празничен календар",
      href: "/za-roditelite/praznichen-kalendar",
      description: "Празници, неучебни дни и инициативи",
    },
  ],
};

export const PRIMARY_DIRECT_LINKS: readonly (NavLinkItem & {
  highlight?: boolean;
})[] = [
  { label: "Седмично меню", href: "/sedmichno-menyu", highlight: true },
  { label: "Документи", href: "/dokumenti" },
  { label: "Събития", href: "/sabitiya" },
  { label: "Контакти", href: "/kontakti" },
];

export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    heading: "За градината",
    links: [
      { label: "Кои сме ние", href: "/za-nas/koi-sme-nie" },
      { label: "Екип и групи", href: "/ekip" },
      { label: "Проекти", href: "/proekti" },
      { label: "Галерия", href: "/galeriya" },
    ],
  },
  {
    heading: "За родителите",
    links: [
      { label: "Седмично меню", href: "/sedmichno-menyu" },
      { label: "Прием", href: "/za-roditelite/priem" },
      {
        label: "Документи при постъпване",
        href: "/za-roditelite/dokumenti-pri-postapvane",
      },
      { label: "Дневен режим", href: "/za-roditelite/dneven-rezhim" },
      { label: "Отсъствия и болест", href: "/za-roditelite/otsastviya" },
      {
        label: "Допълнителни дейности",
        href: "/za-roditelite/dopalnitelni-deynosti",
      },
    ],
  },
  {
    heading: "Прозрачност",
    links: [
      { label: "Бюджет и отчети", href: "/dokumenti/byudzhet-i-otcheti" },
      { label: "Обществен съвет", href: "/dokumenti/obshtestven-savet" },
      { label: "Профил на купувача", href: "/dokumenti/profil-na-kupuvacha" },
      {
        label: "Достъп до информация (ЗДОИ)",
        href: "/dostap-do-informatsiya",
      },
    ],
  },
  {
    heading: "Правна информация",
    links: [
      {
        label: "Декларация за достъпност",
        href: "/deklaratsiya-za-dostapnost",
      },
      {
        label: "Политика за лични данни",
        href: "/politika-za-lichni-danni",
      },
      { label: "Общи условия", href: "/obshti-usloviya" },
      { label: "Карта на сайта", href: "/karta-na-sayta" },
    ],
  },
];

/**
 * The optional „Електронен дневник“ link (site settings → `eDiaryUrl`),
 * appended to a „За родителите“ list. Returns the list unchanged when the
 * address is empty.
 */
export function withEDiaryLink(
  items: readonly NavLinkItem[],
  eDiaryUrl: string | undefined
): readonly NavLinkItem[] {
  if (!eDiaryUrl) return items;
  let host = "";
  try {
    host = new URL(eDiaryUrl).host;
  } catch {
    return items;
  }
  return [
    ...items,
    {
      label: "Електронен дневник",
      href: eDiaryUrl,
      description: `Външен сайт: ${host}`,
      external: true,
    },
  ];
}
