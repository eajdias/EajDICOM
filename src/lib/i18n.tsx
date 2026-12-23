import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Locale = "pt-BR" | "en";

const STORAGE_KEY = "eajdicom_locale";

function readInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "pt-BR") return saved;
  } catch {
    // Ignore storage access errors in restricted webviews.
  }
  return "pt-BR";
}

const PT_BR = {
  common: {
    loading: "Carregando…",
    save: "Salvar",
    saving: "Salvando…",
    revert: "Reverter",
    saved: "Salvo.",
    cancel: "Cancelar",
    edit: "Editar",
    delete: "Excluir",
    confirmDelete: "Confirmar exclusão",
    refresh: "Atualizar",
    open: "abrir",
    closeEsc: "fechar · esc",
    copy: "Copiar",
    copied: "Copiado",
    none: "—",
    optional: "opcional",
  },
  nav: {
    mainAria: "Navegação principal",
    sectionsAria: "Seções",
    subSectionsAria: "Sub-seções",
    sectionSelectAria: "Seção",
    langAria: "Idioma da interface",
    sections: {
      painel: "Painel",
      rede: "Rede DICOM",
      arquivo: "Arquivo",
      worklist: "Worklist",
      atividade: "Atividade",
      sistema: "Sistema",
    },
    subs: {
      scu: "Operações SCU",
      peers: "Nós remotos (Peers)",
      store: "Índice SOP local",
      inspect: "Inspetor Part-10",
      settings: "Identidade SCP",
      mcp: "Servidor MCP",
      cli: "Linha de comando",
      about: "Diretrizes e Sobre",
    },
    ctx: {
      painel: "Visão geral operacional · listener SCP, peers, índice SOP e worklist",
      worklist: "Modality Worklist (DMWL) · etapas agendadas para modalidades",
      atividade: "Fluxo DIMSE em tempo real · persistido em store.sqlite",
    },
  },
  topbar: {
    scpOff: "SCP inativo",
    mcpOff: "MCP off",
    mcpFail: "MCP falha",
  },
  footer: {
    role: "estação operacional DICOM",
    sourcesLabel: "Fonte:",
    ipcLabel: "IPC",
    definitions: "definições",
  },
  glossary: {
    title: "Definições DICOM & Operação",
    subtitle:
      "Referência rápida dos termos de rede, armazenamento e automação utilizados em todas as seções do EajDICOM.",
    items: [
      {
        term: "AE Title",
        def: "Application Entity Title (1–16 caracteres ASCII). Identificador lógico de um nó DICOM na associação de rede.",
      },
      {
        term: "SCP / SCU",
        def: "Service Class Provider (servidor que escuta associações de entrada) e Service Class User (cliente que inicia requisições de saída).",
      },
      {
        term: "C-ECHO",
        def: "Verificação de conectividade DICOM (SOP Class 1.2.840.10008.1.1). Confirma negociação de associação e resposta 0x0000.",
      },
      {
        term: "C-FIND",
        def: "Consulta de metadados nos níveis PATIENT, STUDY, SERIES ou IMAGE, ou consulta de agendamento DMWL.",
      },
      {
        term: "C-MOVE / C-GET",
        def: "Recuperação de imagens: C-MOVE instrui o peer remoto a enviar para um AE destino; C-GET traz as instâncias na mesma associação direto ao arquivo local.",
      },
      {
        term: "C-STORE",
        def: "Transmissão de arquivos DICOM Part-10 (.dcm) entre nós, indexados automaticamente em store.sqlite.",
      },
      {
        term: "DMWL",
        def: "DICOM Modality Worklist — lista de procedimentos e etapas agendadas consultada pelos equipamentos de exame.",
      },
      {
        term: "MCP / CLI",
        def: "Servidor Model Context Protocol local (127.0.0.1) e binário eajdicom-cli compartilhando o mesmo banco SQLite em modo WAL.",
      },
    ],
  },
  pagination: {
    empty: "nenhum registro",
    range: (from: string, to: string, total: string, page: number, pages: number) =>
      `${from}–${to} de ${total} · página ${page} de ${pages}`,
    prev: "‹ Anterior",
    next: "Próxima ›",
  },
  overview: {
    kpi: {
      scp: "Listener SCP",
      scpListening: "Escutando",
      scpDown: "Parado",
      scpDownSub: "verifique a porta em Sistema",
      mcp: "Servidor MCP",
      mcpRunning: "Ativo",
      mcpDisabled: "Desligado",
      mcpFailed: "Falha",
      mcpSubDisabled: "habilitar na aba MCP",
      peers: "Nós remotos",
      peersUnit: "peers",
      peersSub: (ok: number, tested: number) =>
        tested === 0 ? "nenhum C-ECHO recente" : `${ok}/${tested} respondendo`,
      store: "Índice SOP local",
      storeUnit: "instâncias",
      storeSub: (studies: string) => `${studies} estudos indexados`,
      worklist: "Worklist hoje",
      worklistUnit: "agendados",
      worklistSub: (total: string) => `${total} etapas no total`,
      activity: "Atividade · 24h",
      activityUnit: "eventos",
      activitySub: (errors: string) => `${errors} falhas em 24h`,
    },
    actions: {
      sendEcho: "operar SCU",
      rescan: "reescanear arquivo",
      rescanning: "escaneando…",
      newWorklist: "+ agendar DMWL",
      checkAll: "testar todos (C-ECHO)",
      checkingAll: "testando…",
    },
    checklist: {
      title: "Primeiros passos da estação",
      peer: "Cadastrar ao menos um nó DICOM remoto (Peer)",
      study: "Indexar ao menos um estudo no arquivo local (reescanear ou receber C-STORE)",
      mcp: "Ativar o servidor MCP local para integração com agentes LLM (opcional)",
    },
    feed: {
      title: "Fluxo DIMSE recente",
      right: "últimos 20 eventos em tempo real",
      openActivity: "ver histórico completo",
      empty: "— sem tráfego DIMSE registrado; envie um C-ECHO ou aguarde associação de entrada",
      cols: {
        time: "Hora",
        dir: "Dir",
        command: "Comando",
        peer: "Peer AE",
        status: "Estado",
        message: "Mensagem",
      },
    },
    peers: {
      title: "Saúde dos nós remotos · C-ECHO",
      openPeers: "gerenciar peers",
      empty: "— nenhum peer configurado em peers.json",
      noEcho: "sem teste",
      echoOk: (when: string) => `ok · ${when}`,
      echoFail: (when: string) => `falha · ${when}`,
      cols: {
        name: "Nó",
        ae: "AE Title",
        endpoint: "Endereço",
        status: "Último C-ECHO",
      },
    },
    studies: {
      title: "Estudos recentes no índice",
      openStore: "abrir arquivo",
      empty: "— arquivo vazio; deposite arquivos .dcm na pasta ou receba via C-STORE",
      noDate: "—",
      noDesc: "(sem descrição)",
      cols: {
        date: "Data",
        patient: "Paciente",
        desc: "Descrição",
        mod: "Mod",
        instances: "Inst.",
      },
    },
    worklist: {
      title: "Worklist agendada para hoje",
      openWorklist: "abrir worklist",
      empty: "— nenhuma etapa agendada para a data de hoje",
      noTime: "—",
      cols: {
        time: "Hora",
        patient: "Paciente",
        mod: "Mod",
        station: "Estação AE",
      },
    },
    relative: {
      now: "agora",
      min: (m: number) => `há ${m} min`,
      hour: (h: number) => `há ${h} h`,
      day: (d: number) => `há ${d} d`,
    },
  },
  peers: {
    title: "Nós DICOM remotos · peers.json",
    subtitle:
      "Cadastro de Application Entities remotas para operações SCU e resolução de destino em C-MOVE.",
    addBtn: "+ Novo peer",
    empty: "— nenhum nó remoto cadastrado. Clique em “+ Novo peer” para registrar um PACS ou modalidade.",
    cols: {
      name: "Nome",
      ae: "AE Title",
      host: "Host / IP",
      port: "Porta",
      actions: "Ações",
    },
    modalAdd: "Cadastrar peer remoto",
    modalEdit: "Editar peer remoto",
    fields: {
      name: "Nome de exibição",
      nameHint: "Identificação amigável exibida nas tabelas e seletores SCU.",
      ae: "AE Title",
      aeHint: "1–16 caracteres ASCII visíveis anunciados na associação DICOM.",
      host: "Host ou IP",
      hostHint: "Endereço de rede do SCP remoto (ex.: 127.0.0.1 ou pacs.clinica.local).",
      port: "Porta TCP",
      portHint: "Porta onde o SCP remoto escuta (comuns: 104, 4242, 11112).",
    },
  },
  scu: {
    title: "Cliente DIMSE de saída · SCU",
    subtitle: "Disparo interativo de C-ECHO, C-FIND, C-MOVE, C-GET e C-STORE contra peers configurados.",
    peerLabel: "Peer de destino",
    peerHint: "Nós cadastrados na aba Nós remotos (Peers).",
    noPeers: "Nenhum peer cadastrado",
    opLabel: "Operação DIMSE",
    running: "executando associação…",
    errNoPeer: "Cadastre um peer remoto antes de executar operações SCU.",
    errNoDestAe: "Informe o AE Title de destino para o C-MOVE.",
    errNoStudy: "Selecione ao menos um estudo do arquivo local.",
    errEmptyStudies: "Os estudos selecionados não possuem instâncias indexadas. Reescaneie o arquivo.",
    runBtn: {
      echo: "Enviar C-ECHO",
      find: "Executar C-FIND",
      move: "Enviar C-MOVE",
      get: "Executar C-GET",
      store: "Enviar C-STORE",
    },
    echoNote:
      "C-ECHO não exige parâmetros adicionais. Clique em “Enviar C-ECHO” para negociar a SOP Class Verification e validar resposta 0x0000.",
    store: {
      label: "Estudos locais para envio",
      hint: "Todas as instâncias SOP vinculadas aos estudos marcados serão transmitidas ao peer.",
      selectedSummary: (sel: number, total: number, inst: number) =>
        `${sel} de ${total} estudos marcados · ${inst} instâncias`,
      empty: "— nenhum estudo no índice local. Receba via C-STORE ou deposite arquivos .dcm no diretório.",
      selectAll: "Marcar todos",
      clearAll: "Limpar seleção",
      noPatient: "(sem nome)",
      noDesc: "(sem descrição)",
      instances: "inst.",
      resultHeader: (ok: number, total: number) => `${ok} de ${total} arquivos armazenados com sucesso`,
    },
    query: {
      root: "Raiz Q/R",
      rootHint: "Study Root usa StudyInstanceUID como chave raiz; Patient Root parte de PatientID.",
      studyRoot: "Study Root",
      patientRoot: "Patient Root",
      level: "Nível da consulta",
      patientNameHint: "Aceita curingas * e ?.",
      studyDateHint: "YYYYMMDD ou faixa YYYYMMDD-YYYYMMDD.",
      returnKeys: "Chaves de retorno (Universal Matching)",
      returnKeysHint: "Tags separadas por vírgula solicitadas vazias para retorno na resposta.",
      destAe: "AE Title de destino (Move Destination)",
      destAeHint: "O peer de origem precisa conhecer este AE Title para abrir a sub-associação de entrega.",
    },
    results: {
      title: "Resultado da operação",
      completed: "concluídas",
      failed: "falhas",
      receivedSummary: (n: number) => `${n} instâncias SOP recebidas e ingeridas no arquivo local`,
      matchesSummary: (n: number, ms: number) => `${n} resultado(s) em ${ms} ms`,
      noMatches: "— nenhum registro retornado pelo peer",
    },
  },
  activity: {
    title: "Registro de associações e eventos DIMSE",
    rightNote: "persistido em store.sqlite · limite de 50.000 linhas",
    pause: "Pausar stream",
    resume: "Retomar stream",
    pausedHint: "stream pausado — novos eventos ocultos",
    clear: "Limpar log",
    confirmClear: "Clique novamente p/ limpar",
    newEventsBanner: (n: number) => `${n} novo(s) evento(s) recebido(s) — ir para o topo`,
    searchPlaceholder: "Filtrar por mensagem, comando ou AE Title…",
    directions: {
      all: "Todas",
      inbound: "Entrada",
      outbound: "Saída",
      info: "Info",
    },
    statuses: {
      all: "Todos estados",
      info: "Info",
      success: "Sucesso",
      warning: "Alerta",
      error: "Erro",
    },
    empty: "— nenhum evento registrado para o filtro atual",
    cols: {
      time: "Horário",
      dir: "Dir",
      peer: "Peer AE",
      command: "Comando",
      status: "Estado",
      message: "Mensagem",
    },
  },
  store: {
    title: "Índice local de instâncias SOP",
    subtitle: "Hierarquia Estudo → Série → Instância indexada em SQLite sobre o diretório de armazenamento.",
    rescanBtn: "Reescanear agora",
    scanningBtn: "Escaneando…",
    indexedLabel: (count: string, studies: string) =>
      `${count} instâncias SOP em ${studies} estudos`,
    lastScan: (seen: number, ins: number, upd: number, skip: number, err: number, ms: number) =>
      `última varredura: ${seen} vistos · ${ins} novos · ${upd} atualizados · ${skip} ignorados${err > 0 ? ` · ${err} erros` : ""} · ${ms} ms`,
    empty: "— nenhum estudo indexado. Deposite arquivos .dcm na pasta configurada ou receba via C-STORE e clique em “Reescanear agora”.",
    noPatient: "(sem nome de paciente)",
    noDesc: "(sem descrição)",
    loadingSeries: "Carregando séries…",
    noSeries: "— sem séries",
    loadingInstances: "Carregando instâncias…",
    noInstances: "— sem instâncias",
    seriesWord: "séries",
    instancesWord: "instâncias",
  },
  inspect: {
    title: "Inspetor de arquivo DICOM Part-10",
    subtitle: "Arraste qualquer arquivo .dcm sobre esta janela para inspecionar cabeçalho meta e árvore completa de tags sem gravar no índice.",
    dropIdle: "Arraste e solte um arquivo DICOM Part-10 (.dcm) em qualquer área desta tela",
    dropReading: "Lendo estrutura DICOM…",
    filterPlaceholder: "Filtrar por tag (0010,0010), palavra-chave ou valor…",
    elementsCount: (vis: string, tot: string) => `${vis} de ${tot} elementos`,
    metaTitle: "Metadados do arquivo",
    meta: {
      file: "Arquivo",
      path: "Caminho",
      size: "Tamanho",
      ts: "Transfer Syntax UID",
      sopClass: "Media Storage SOP Class",
      sopInst: "Media Storage SOP Instance",
      count: "Elementos de topo",
    },
    cols: {
      tag: "Tag",
      name: "Nome / Keyword",
      vr: "VR",
      len: "Tam.",
      value: "Valor",
    },
    itemLabel: (n: number) => `Item #${n}`,
  },
  worklist: {
    title: "Modality Worklist (DMWL) · Etapas agendadas",
    subtitle: "Procedimentos agendados respondidos via C-FIND no modelo Modality Worklist Information Model.",
    addBtn: "+ Nova etapa",
    empty: "— nenhuma etapa agendada na worklist. Clique em “+ Nova etapa” para criar um agendamento.",
    formAdd: "Agendar nova etapa DMWL",
    formEdit: "Editar etapa DMWL",
    cols: {
      scheduled: "Data / Hora",
      patient: "Paciente",
      accession: "Accession #",
      procedure: "Procedimento",
      modality: "Mod",
      station: "Estação AE",
      actions: "Ações",
    },
    fields: {
      accession: "Accession Number",
      modality: "Modalidade",
      patientId: "ID do Paciente (PatientID)",
      patientName: "Nome do Paciente (PatientName)",
      patientNameHint: 'Formato DICOM PN: "Sobrenome^Nome".',
      birthDate: "Data de nascimento",
      birthDateHint: "YYYYMMDD",
      sex: "Sexo",
      schedDate: "Data agendada",
      schedDateHint: "YYYYMMDD",
      schedTime: "Hora agendada",
      schedTimeHint: "HHMMSS ou HHMM (opcional)",
      stationAe: "AE Title da estação agendada",
      stationAeHint: "Modalidade que consultará e executará esta etapa.",
      reqProcDesc: "Descrição do procedimento solicitado",
      stepDesc: "Descrição da etapa agendada (SPS)",
      advanced: "Avançado (UIDs e IDs — gerados automaticamente se vazios)",
      studyUid: "Study Instance UID",
      spsId: "Scheduled Procedure Step ID",
      reqProcId: "Requested Procedure ID",
    },
  },
  settings: {
    title: "Identidade DICOM local & Armazenamento",
    subtitle: "Alterações entram em vigor ao salvar (hot-reload do listener SCP sem reiniciar o aplicativo).",
    aeLabel: "Local AE Title",
    aeHint: "1–16 caracteres ASCII visíveis. Identificador anunciado pelo EajDICOM. Padrão: EAJDICOM.",
    portLabel: "Porta de escuta SCP",
    portHint: "Porta TCP para associações DICOM de entrada (≥ 1024; convenção DICOM: 11112).",
    portFallback: (bound: number, saved: number) =>
      `Escutando na porta ${bound} (a porta salva ${saved} estava ocupada; a configuração salva não foi alterada).`,
    strictLabel: "Exigir Called AE Title correspondente",
    strictHint:
      "Rejeita associações cujo Called AE Title difira do Local AE Title acima. Desligado por padrão para facilitar testes.",
    storeLabel: "Diretório de armazenamento (Store)",
    storeHint: "Caminho absoluto onde instâncias SOP recebidas são gravadas e indexadas. Criado ao salvar se não existir.",
    securityWarning:
      "Sem TLS e sem autenticação: o SCP escuta em todas as interfaces locais (0.0.0.0). Utilize apenas em rede local controlada ou atrás de firewall.",
  },
  mcp: {
    title: "Servidor local Model Context Protocol (MCP)",
    subtitle:
      "Expõe ferramentas de leitura, gerência de peers e operações SCU via Streamable HTTP em 127.0.0.1 para clientes LLM (Claude Code, Cursor, Claude Desktop).",
    statusRunning: (addr: string) => `ativo em ${addr}`,
    statusFailed: "falha ao iniciar",
    statusDisabled: "desativado",
    portFallback: (saved: number, bound: number) =>
      `A porta salva ${saved} estava ocupada; servindo temporariamente em ${bound}.`,
    startFailed: (reason: string) => `Falha ao iniciar servidor MCP: ${reason}`,
    enableLabel: "Habilitar servidor MCP local",
    portLabel: "Porta TCP do MCP (127.0.0.1)",
    portHint: "Deve ser diferente da porta DICOM SCP. Padrão: 7300.",
    snippetTitle: "Configuração JSON (mcpServers)",
    snippetNote:
      "Cole no arquivo de configuração do cliente MCP (ex.: ~/.claude.json ou Cursor). Usa a porta atualmente salva/ativa.",
    disabledWarn: "Servidor atualmente desligado — habilite e salve antes de conectar.",
    cliTitle: "Registro rápido · Claude Code CLI",
    cliNote: "Execute no terminal para registrar ou atualizar o servidor MCP.",
    copyErr: (msg: string) => `Não foi possível copiar automaticamente: ${msg}`,
  },
  cli: {
    title: "Driver de Linha de Comando · eajdicom-cli",
    subtitle:
      "Instala o comando eajdicom-cli no PATH do usuário para operar consultas SQLite/WAL e comandos SCU diretamente do terminal.",
    statusTitle: "Estado da instalação no sistema",
    checking: "Verificando estado no PATH…",
    states: {
      installed: "Instalado e ativo no PATH",
      stale: "Desatualizado — eajdicom-cli aponta para outro binário ou PATH incompleto",
      unsupported: "Instalação automática indisponível nesta plataforma",
      notInstalled: "Não instalado no PATH",
    },
    labels: {
      binary: "Binário",
      installPath: "Destino",
      platform: "Plataforma",
    },
    buttons: {
      install: "Instalar no PATH",
      reinstall: "Reinstalar",
      replace: "Substituir",
      installing: "Instalando…",
      uninstall: "Desinstalar",
      uninstalling: "Removendo…",
    },
    installedAt: (p: string) => `Instalado em ${p}`,
    unsupportedNote: "Use o binário standalone eajdicom-cli diretamente.",
    usageTitle: "Exemplos de uso no terminal",
    usageSubtitle: "Execute eajdicom-cli --help para listar todos os subcomandos e flags globais (--json, --data-dir, -v).",
  },
  about: {
    title: "Diretrizes da estação · EajDICOM",
    subtitle: "Resumo operacional da arquitetura, persistência e capacidades DICOM suportadas.",
    tableCols: {
      item: "Componente",
      state: "Especificação",
      where: "Onde configurar / inspecionar",
    },
    rows: (version: string) => [
      ["Versão do aplicativo", `EajDICOM v${version}`, "Cabeçalho global e rodapé"],
      ["Tema visual", "v5-dense escuro (alto contraste AA)", "Paleta clara automática apenas para impressão (@media print)"],
      ["Idioma", "Português (PT-BR) padrão · Inglês (EN)", "Alternador PT-BR | EN no topo direito"],
      ["SCP DICOM (entrada)", "C-ECHO, C-FIND, C-STORE, C-MOVE, C-GET e DMWL", "Sistema → Identidade SCP (AE Title e porta)"],
      ["SCU DICOM (saída)", "C-ECHO, C-FIND, C-MOVE, C-GET e C-STORE", "Rede DICOM → Operações SCU e Nós remotos"],
      ["SOP Classes Storage", "CT, MR, US, CR, DX, Secondary Capture e Encapsulated PDF", "Negociação automática em Implicit/Explicit VR LE e JPEG Baseline"],
      ["Persistência local", "config.json · peers.json · store.sqlite · worklist.sqlite", "Diretório de dados do app (%APPDATA%\\com.eajdicom.app\\ no Windows)"],
      ["Automação externa", "Servidor HTTP MCP (127.0.0.1) + eajdicom-cli", "Sistema → Servidor MCP / Linha de comando"],
    ],
    scopeTitle: "Escopo e segurança operacional",
    scopeBullets: [
      "Ferramenta de engenharia, homologação e testes de integração DICOM — não é dispositivo médico ou produto clínico.",
      "Comunicação DIMSE sem TLS/autenticação nesta versão: opere exclusivamente em redes locais confiáveis ou ambientes isolados.",
      "Banco SQLite em modo WAL permite uso simultâneo entre a interface desktop, o servidor MCP e o eajdicom-cli.",
    ],
  },
};

export type Translations = typeof PT_BR;

const EN: Translations = {
  common: {
    loading: "Loading…",
    save: "Save",
    saving: "Saving…",
    revert: "Revert",
    saved: "Saved.",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    confirmDelete: "Confirm delete",
    refresh: "Refresh",
    open: "open",
    closeEsc: "close · esc",
    copy: "Copy",
    copied: "Copied",
    none: "—",
    optional: "optional",
  },
  nav: {
    mainAria: "Primary navigation",
    sectionsAria: "Sections",
    subSectionsAria: "Sub-sections",
    sectionSelectAria: "Section",
    langAria: "Interface language",
    sections: {
      painel: "Dashboard",
      rede: "DICOM Network",
      arquivo: "Archive",
      worklist: "Worklist",
      atividade: "Activity",
      sistema: "System",
    },
    subs: {
      scu: "SCU Operations",
      peers: "Remote Nodes (Peers)",
      store: "Local SOP Index",
      inspect: "Part-10 Inspector",
      settings: "SCP Identity",
      mcp: "MCP Server",
      cli: "Command Line",
      about: "Guidelines & About",
    },
    ctx: {
      painel: "Operational overview · SCP listener, peers, SOP index & worklist",
      worklist: "Modality Worklist (DMWL) · scheduled procedure steps",
      atividade: "Live DIMSE event stream · persisted in store.sqlite",
    },
  },
  topbar: {
    scpOff: "SCP offline",
    mcpOff: "MCP off",
    mcpFail: "MCP error",
  },
  footer: {
    role: "DICOM operational workstation",
    sourcesLabel: "Source:",
    ipcLabel: "IPC",
    definitions: "definitions",
  },
  glossary: {
    title: "DICOM & Operational Definitions",
    subtitle:
      "Quick reference for network, storage, and automation terms used across EajDICOM.",
    items: [
      {
        term: "AE Title",
        def: "Application Entity Title (1–16 printable ASCII chars). Logical identifier of a DICOM node during association negotiation.",
      },
      {
        term: "SCP / SCU",
        def: "Service Class Provider (server listening for inbound associations) and Service Class User (client initiating outbound requests).",
      },
      {
        term: "C-ECHO",
        def: "DICOM Verification ping (SOP Class 1.2.840.10008.1.1). Confirms association negotiation and 0x0000 status response.",
      },
      {
        term: "C-FIND",
        def: "Metadata query across PATIENT, STUDY, SERIES, or IMAGE levels, or DMWL scheduled worklist queries.",
      },
      {
        term: "C-MOVE / C-GET",
        def: "Instance retrieval: C-MOVE instructs the peer to forward to a destination AE; C-GET pulls instances back over the same association into the local store.",
      },
      {
        term: "C-STORE",
        def: "Transmission of DICOM Part-10 (.dcm) files between nodes, indexed automatically in store.sqlite.",
      },
      {
        term: "DMWL",
        def: "DICOM Modality Worklist — scheduled procedure steps queried by imaging modalities.",
      },
      {
        term: "MCP / CLI",
        def: "Local Model Context Protocol server (127.0.0.1) and eajdicom-cli binary sharing the same WAL-mode SQLite database.",
      },
    ],
  },
  pagination: {
    empty: "no records",
    range: (from: string, to: string, total: string, page: number, pages: number) =>
      `${from}–${to} of ${total} · page ${page} of ${pages}`,
    prev: "‹ Previous",
    next: "Next ›",
  },
  overview: {
    kpi: {
      scp: "SCP listener",
      scpListening: "Listening",
      scpDown: "Stopped",
      scpDownSub: "check port in System",
      mcp: "MCP server",
      mcpRunning: "Running",
      mcpDisabled: "Disabled",
      mcpFailed: "Failed",
      mcpSubDisabled: "enable in MCP tab",
      peers: "Remote nodes",
      peersUnit: "peers",
      peersSub: (ok: number, tested: number) =>
        tested === 0 ? "no recent C-ECHO" : `${ok}/${tested} reachable`,
      store: "Local SOP index",
      storeUnit: "instances",
      storeSub: (studies: string) => `${studies} indexed studies`,
      worklist: "Worklist today",
      worklistUnit: "scheduled",
      worklistSub: (total: string) => `${total} total steps`,
      activity: "Activity · 24h",
      activityUnit: "events",
      activitySub: (errors: string) => `${errors} errors in 24h`,
    },
    actions: {
      sendEcho: "open SCU",
      rescan: "rescan store",
      rescanning: "scanning…",
      newWorklist: "+ add DMWL",
      checkAll: "check all (C-ECHO)",
      checkingAll: "checking…",
    },
    checklist: {
      title: "Workstation quick setup",
      peer: "Register at least one remote DICOM node (Peer)",
      study: "Index at least one study in the local store (rescan or receive C-STORE)",
      mcp: "Enable the local MCP server so LLM clients can connect (optional)",
    },
    feed: {
      title: "Recent DIMSE stream",
      right: "latest 20 live events",
      openActivity: "view full log",
      empty: "— no DIMSE traffic recorded yet; send a C-ECHO or wait for an inbound association",
      cols: {
        time: "Time",
        dir: "Dir",
        command: "Command",
        peer: "Peer AE",
        status: "Status",
        message: "Message",
      },
    },
    peers: {
      title: "Remote node health · C-ECHO",
      openPeers: "manage peers",
      empty: "— no peers configured in peers.json",
      noEcho: "untested",
      echoOk: (when: string) => `ok · ${when}`,
      echoFail: (when: string) => `failed · ${when}`,
      cols: {
        name: "Node",
        ae: "AE Title",
        endpoint: "Endpoint",
        status: "Latest C-ECHO",
      },
    },
    studies: {
      title: "Recent studies in index",
      openStore: "open archive",
      empty: "— store is empty; drop .dcm files into the directory or receive via C-STORE",
      noDate: "—",
      noDesc: "(no description)",
      cols: {
        date: "Date",
        patient: "Patient",
        desc: "Description",
        mod: "Mod",
        instances: "Inst.",
      },
    },
    worklist: {
      title: "Today's scheduled worklist",
      openWorklist: "open worklist",
      empty: "— nothing scheduled for today",
      noTime: "—",
      cols: {
        time: "Time",
        patient: "Patient",
        mod: "Mod",
        station: "Station AE",
      },
    },
    relative: {
      now: "just now",
      min: (m: number) => `${m}m ago`,
      hour: (h: number) => `${h}h ago`,
      day: (d: number) => `${d}d ago`,
    },
  },
  peers: {
    title: "Remote DICOM nodes · peers.json",
    subtitle:
      "Configured remote Application Entities for SCU operations and C-MOVE destination resolution.",
    addBtn: "+ Add peer",
    empty: "— no remote nodes configured. Click “+ Add peer” to register a PACS or modality.",
    cols: {
      name: "Name",
      ae: "AE Title",
      host: "Host / IP",
      port: "Port",
      actions: "Actions",
    },
    modalAdd: "Add remote peer",
    modalEdit: "Edit remote peer",
    fields: {
      name: "Display name",
      nameHint: "Friendly label shown in tables and SCU selectors.",
      ae: "AE Title",
      aeHint: "1–16 printable ASCII characters used on the wire.",
      host: "Host or IP",
      hostHint: "Network hostname or IP of the remote SCP.",
      port: "TCP port",
      portHint: "Port the remote SCP listens on (commonly 104, 4242, or 11112).",
    },
  },
  scu: {
    title: "Outbound DIMSE Client · SCU",
    subtitle: "Send interactive C-ECHO, C-FIND, C-MOVE, C-GET, and C-STORE requests to configured peers.",
    peerLabel: "Target peer",
    peerHint: "Nodes configured under Remote Nodes (Peers).",
    noPeers: "No peers configured",
    opLabel: "DIMSE operation",
    running: "running association…",
    errNoPeer: "Add a peer on the Remote Nodes tab first.",
    errNoDestAe: "Move Destination AE Title is required.",
    errNoStudy: "Select at least one study from the local store.",
    errEmptyStudies: "Selected studies have no indexed instances. Rescan the store.",
    runBtn: {
      echo: "Send C-ECHO",
      find: "Run C-FIND",
      move: "Send C-MOVE",
      get: "Run C-GET",
      store: "Send C-STORE",
    },
    echoNote:
      "C-ECHO takes no parameters. Click “Send C-ECHO” to negotiate the Verification SOP Class and confirm a 0x0000 response.",
    store: {
      label: "Local studies to send",
      hint: "Every SOP Instance under each checked study will be transmitted to the peer.",
      selectedSummary: (sel: number, total: number, inst: number) =>
        `${sel} of ${total} studies checked · ${inst} instances`,
      empty: "— no studies in local store. Receive via C-STORE or drop .dcm files into the directory.",
      selectAll: "Select all",
      clearAll: "Clear all",
      noPatient: "(no name)",
      noDesc: "(no description)",
      instances: "inst.",
      resultHeader: (ok: number, total: number) => `${ok} of ${total} files stored successfully`,
    },
    query: {
      root: "Q/R root",
      rootHint: "Study Root keys off StudyInstanceUID; Patient Root keys off PatientID.",
      studyRoot: "Study Root",
      patientRoot: "Patient Root",
      level: "Query level",
      patientNameHint: "Wildcards * and ? allowed.",
      studyDateHint: "YYYYMMDD or YYYYMMDD-YYYYMMDD range.",
      returnKeys: "Return keys (Universal Matching)",
      returnKeysHint: "Comma-separated tag names requested empty so the response carries them.",
      destAe: "Move Destination AE Title",
      destAeHint: "The source peer must recognize this AE Title to open the sub-association.",
    },
    results: {
      title: "Operation result",
      completed: "completed",
      failed: "failed",
      receivedSummary: (n: number) => `${n} SOP Instance(s) received into the local store`,
      matchesSummary: (n: number, ms: number) => `${n} match(es) in ${ms} ms`,
      noMatches: "— no matching records returned by peer",
    },
  },
  activity: {
    title: "DICOM association & DIMSE event log",
    rightNote: "persisted in store.sqlite · capped at 50,000 rows",
    pause: "Pause stream",
    resume: "Resume stream",
    pausedHint: "stream paused — new events skipped",
    clear: "Clear log",
    confirmClear: "Click again to clear",
    newEventsBanner: (n: number) => `${n} new event(s) received — jump to latest`,
    searchPlaceholder: "Filter by message, command, or AE Title…",
    directions: {
      all: "All",
      inbound: "Inbound",
      outbound: "Outbound",
      info: "Info",
    },
    statuses: {
      all: "All statuses",
      info: "Info",
      success: "Success",
      warning: "Warning",
      error: "Error",
    },
    empty: "— no events matching the current filter",
    cols: {
      time: "Time",
      dir: "Dir",
      peer: "Peer AE",
      command: "Command",
      status: "Status",
      message: "Message",
    },
  },
  store: {
    title: "Local SOP Instance Index",
    subtitle: "Study → Series → Instance hierarchy indexed in SQLite over the configured store directory.",
    rescanBtn: "Rescan now",
    scanningBtn: "Scanning…",
    indexedLabel: (count: string, studies: string) =>
      `${count} SOP instances across ${studies} studies`,
    lastScan: (seen: number, ins: number, upd: number, skip: number, err: number, ms: number) =>
      `last scan: ${seen} seen · ${ins} new · ${upd} updated · ${skip} skipped${err > 0 ? ` · ${err} errors` : ""} · ${ms} ms`,
    empty: "— no studies indexed. Drop .dcm files into the store directory or receive via C-STORE and click “Rescan now”.",
    noPatient: "(no patient name)",
    noDesc: "(no description)",
    loadingSeries: "Loading series…",
    noSeries: "— no series",
    loadingInstances: "Loading instances…",
    noInstances: "— no instances",
    seriesWord: "series",
    instancesWord: "instances",
  },
  inspect: {
    title: "DICOM Part-10 File Inspector",
    subtitle: "Drop any .dcm file onto this window to inspect its meta header and recursive tag tree without touching the store.",
    dropIdle: "Drag and drop a DICOM Part-10 (.dcm) file anywhere on this screen",
    dropReading: "Reading DICOM structure…",
    filterPlaceholder: "Filter by tag (0010,0010), keyword, or value…",
    elementsCount: (vis: string, tot: string) => `${vis} of ${tot} elements`,
    metaTitle: "File metadata",
    meta: {
      file: "File",
      path: "Path",
      size: "Size",
      ts: "Transfer Syntax UID",
      sopClass: "Media Storage SOP Class",
      sopInst: "Media Storage SOP Instance",
      count: "Top-level elements",
    },
    cols: {
      tag: "Tag",
      name: "Name / Keyword",
      vr: "VR",
      len: "Length",
      value: "Value",
    },
    itemLabel: (n: number) => `Item #${n}`,
  },
  worklist: {
    title: "Modality Worklist (DMWL) · Scheduled steps",
    subtitle: "Scheduled procedure steps served via C-FIND on the Modality Worklist Information Model.",
    addBtn: "+ Add entry",
    empty: "— no worklist entries scheduled. Click “+ Add entry” to schedule a procedure step.",
    formAdd: "Add DMWL scheduled step",
    formEdit: "Edit DMWL scheduled step",
    cols: {
      scheduled: "Date / Time",
      patient: "Patient",
      accession: "Accession #",
      procedure: "Procedure",
      modality: "Mod",
      station: "Station AE",
      actions: "Actions",
    },
    fields: {
      accession: "Accession Number",
      modality: "Modality",
      patientId: "Patient ID",
      patientName: "Patient Name",
      patientNameHint: 'DICOM PN format: "Family^Given".',
      birthDate: "Birth Date",
      birthDateHint: "YYYYMMDD",
      sex: "Sex",
      schedDate: "Scheduled Date",
      schedDateHint: "YYYYMMDD",
      schedTime: "Scheduled Time",
      schedTimeHint: "HHMMSS or HHMM (optional)",
      stationAe: "Scheduled Station AE Title",
      stationAeHint: "Modality AE that queries and performs this step.",
      reqProcDesc: "Requested Procedure Description",
      stepDesc: "Scheduled Procedure Step Description",
      advanced: "Advanced (UIDs and IDs — auto-generated when empty)",
      studyUid: "Study Instance UID",
      spsId: "Scheduled Procedure Step ID",
      reqProcId: "Requested Procedure ID",
    },
  },
  settings: {
    title: "Local DICOM Identity & Storage",
    subtitle: "Changes apply immediately on save (SCP listener hot-reloads without restarting the app).",
    aeLabel: "Local AE Title",
    aeHint: "1–16 printable ASCII characters announced by EajDICOM. Default: EAJDICOM.",
    portLabel: "SCP listen port",
    portHint: "TCP port for inbound DICOM associations (≥ 1024; DICOM convention: 11112).",
    portFallback: (bound: number, saved: number) =>
      `Listening on port ${bound} (saved port ${saved} was busy; saved setting unchanged).`,
    strictLabel: "Require matching Called AE Title",
    strictHint:
      "Reject inbound associations addressed to any AE Title other than Local AE Title. Off by default for testing.",
    storeLabel: "Store directory",
    storeHint: "Absolute path where received SOP Instances are written and indexed. Created on save if missing.",
    securityWarning:
      "No TLS and no authentication: the SCP listens on all local interfaces (0.0.0.0). Use only on a trusted local network or behind a firewall.",
  },
  mcp: {
    title: "Local Model Context Protocol (MCP) Server",
    subtitle:
      "Exposes read, peer-management, and SCU tools over Streamable HTTP on 127.0.0.1 for LLM clients (Claude Code, Cursor, Claude Desktop).",
    statusRunning: (addr: string) => `running on ${addr}`,
    statusFailed: "failed to start",
    statusDisabled: "disabled",
    portFallback: (saved: number, bound: number) =>
      `Saved port ${saved} was busy; serving on ${bound}.`,
    startFailed: (reason: string) => `MCP server failed to start: ${reason}`,
    enableLabel: "Enable local MCP server",
    portLabel: "MCP TCP port (127.0.0.1)",
    portHint: "Must differ from the DICOM SCP listen port. Default: 7300.",
    snippetTitle: "Client JSON configuration (mcpServers)",
    snippetNote:
      "Paste into your MCP client config (e.g. ~/.claude.json or Cursor). Uses the currently saved/bound port.",
    disabledWarn: "Server is currently disabled — enable and save before connecting.",
    cliTitle: "Quick registration · Claude Code CLI",
    cliNote: "Run in a terminal to register or update the MCP server entry.",
    copyErr: (msg: string) => `Could not copy automatically: ${msg}`,
  },
  cli: {
    title: "Command-Line Driver · eajdicom-cli",
    subtitle:
      "Installs the eajdicom-cli command onto your user PATH to run WAL-safe SQLite queries and SCU commands from any terminal.",
    statusTitle: "System installation status",
    checking: "Checking PATH status…",
    states: {
      installed: "Installed and active on PATH",
      stale: "Stale — eajdicom-cli points to a different binary or incomplete PATH",
      unsupported: "Automatic install unavailable on this platform",
      notInstalled: "Not installed on PATH",
    },
    labels: {
      binary: "Binary",
      installPath: "Install path",
      platform: "Platform",
    },
    buttons: {
      install: "Install on PATH",
      reinstall: "Reinstall",
      replace: "Replace",
      installing: "Installing…",
      uninstall: "Uninstall",
      uninstalling: "Removing…",
    },
    installedAt: (p: string) => `Installed at ${p}`,
    unsupportedNote: "Use the standalone eajdicom-cli binary directly.",
    usageTitle: "Terminal usage examples",
    usageSubtitle: "Run eajdicom-cli --help to inspect every subcommand and global flag (--json, --data-dir, -v).",
  },
  about: {
    title: "Workstation Guidelines · EajDICOM",
    subtitle: "Operational summary of architecture, persistence, and supported DICOM capabilities.",
    tableCols: {
      item: "Component",
      state: "Specification",
      where: "Where to configure / inspect",
    },
    rows: (version: string) => [
      ["Application version", `EajDICOM v${version}`, "Global topbar and footer"],
      ["Visual theme", "v5-dense dark (AA high contrast)", "Light palette automatically enabled only for @media print"],
      ["Language", "Portuguese (PT-BR) default · English (EN)", "PT-BR | EN segmented toggle in topbar"],
      ["DICOM SCP (inbound)", "C-ECHO, C-FIND, C-STORE, C-MOVE, C-GET & DMWL", "System → SCP Identity (AE Title and port)"],
      ["DICOM SCU (outbound)", "C-ECHO, C-FIND, C-MOVE, C-GET & C-STORE", "DICOM Network → SCU Operations & Remote Nodes"],
      ["Storage SOP Classes", "CT, MR, US, CR, DX, Secondary Capture & Encapsulated PDF", "Negotiated automatically with Implicit/Explicit VR LE & JPEG Baseline"],
      ["Local persistence", "config.json · peers.json · store.sqlite · worklist.sqlite", "Platform app config directory (%APPDATA%\\com.eajdicom.app\\ on Windows)"],
      ["External automation", "HTTP MCP Server (127.0.0.1) + eajdicom-cli", "System → MCP Server / Command Line"],
    ],
    scopeTitle: "Operational scope & security",
    scopeBullets: [
      "Engineering, validation, and DICOM integration testing tool — not a clinical or regulated medical device.",
      "DIMSE and local MCP run without TLS/authentication in this build: operate strictly on trusted local networks or behind a firewall.",
      "WAL-mode SQLite allows concurrent access across the desktop UI, MCP server, and eajdicom-cli.",
    ],
  },
};

const CATALOG: Record<Locale, Translations> = {
  "pt-BR": PT_BR,
  en: EN,
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Translations;
  fmtInt: (n: number | null | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => readInitialLocale());

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const fmtInt = useCallback(
    (n: number | null | undefined) => {
      if (n === null || n === undefined || Number.isNaN(n)) return "—";
      return n.toLocaleString(locale);
    },
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: CATALOG[locale],
      fmtInt,
    }),
    [locale, setLocale, fmtInt],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
