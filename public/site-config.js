export const SITE_CONFIG = {
  brand: "GBM Web",
  descriptor: "Sites para Empresas",
  title: "Seu negócio, uma presença à altura",
  subtitle: "Design com personalidade e sites feitos para transformar quem encontra sua empresa em quem quer falar com você",
  email: "",
  whatsapp: "5511958974750",
  whatsappMessage: "Olá, Giovanni! Vim pelo site da GBM Web e quero conversar sobre um site para minha empresa",
  instagram: "",
  location: "Cidade Líder · São Paulo",
  // Each plan points to the example that shows it (the demos in /projetos), shown next to the price.
  // Each plan shows next to its price the demo (in /projetos) that fits what the plan includes.
  // "price" is where the plan starts; the page always shows it as "a partir de".
  plans: [
    {
      name: "Essencial",
      price: "R$ 300",
      description: "Uma página com o que o cliente precisa saber antes de chamar: o que você faz, horários, endereço e o botão do WhatsApp",
      idealFor: "Autônomos e pequenos comércios",
      featured: false,
      features: ["Sua marca: nome e cores", "Serviços ou produtos", "Horários e endereço", "Botão do WhatsApp", "Feito para o celular", "Publicação do site"],
      examples: [
        { name: "Terra & Mesa", kind: "restaurante", href: "/projetos#restaurante", screen: "/assets/screens/restaurante.webp", summary: "Cardápio com preços, horário, endereço e WhatsApp numa página" }
      ]
    },
    {
      name: "Profissional",
      price: "R$ 500",
      description: "Tudo do Essencial, mais fotos do seu trabalho, o mapa para chegar e um formulário para o cliente pedir orçamento ou horário",
      idealFor: "Quem quer mostrar o trabalho e receber orçamentos",
      featured: true,
      features: ["Tudo do Essencial", "Galeria de fotos", "Formulário de orçamento ou agendamento", "Mapa do Google", "SEO básico e redes sociais"],
      examples: [
        { name: "Época", kind: "barbearia", href: "/projetos#barbearia", screen: "/assets/screens/barbearia.webp", summary: "Serviços com preço, galeria de cortes e agendamento que chega pronto no WhatsApp" },
        { name: "Pata Club", kind: "pet shop", href: "/projetos#petshop", screen: "/assets/screens/petshop.webp", summary: "Banho calculado pela raça e porte, agenda com leva e traz e clube" }
      ]
    },
    {
      name: "Premium",
      price: "R$ 700",
      description: "Tudo do Profissional, mais catálogo ou portfólio organizado por categorias, layout personalizado e microinterações",
      idealFor: "Empresas com muitos produtos ou projetos",
      featured: false,
      features: ["Tudo do Profissional", "Catálogo ou portfólio", "Organização por categorias", "Layout personalizado", "Microinterações e refinamento"],
      examples: [
        { name: "Prensa", kind: "hamburgueria", href: "/projetos#hamburgueria", screen: "/assets/screens/hamburgueria.webp", summary: "Cardápio por categorias, monte o seu lanche e pedido pronto para o WhatsApp" }
      ]
    }
  ]
};
