# Base de conhecimento do Chat da Nexos (primeira leva). Cada item: categoria, perguntas (jeitos de perguntar),
# palavras-chave extras, resposta e fonte. As respostas de treino seguem o programa de base da Nexos
# (maior parte leve, estímulo moderado controlado, volume subindo aos poucos, semana leve, força junto com a corrida)
# e sempre devolvem a decisão para o treinador.
T = 'Quem define o seu caso é o seu treinador, pela planilha.'
B = []
def a(c, q, r, k='', f=''):
    B.append({'c': c, 'q': q if isinstance(q, list) else [q], 'k': k, 'r': r, 'f': f})

# ---------------- TREINO DE CORRIDA (programa de base da Nexos) ----------------
a('treino', ['por que tenho que correr devagar se quero ficar rápido', 'correr devagar para ficar rápido', 'por que correr devagar', 'por que o treino leve é tão lento', 'para que serve o Z2', 'o que é Z2'],
  'Na Nexos, quase todo o seu volume é leve (Z2), em ritmo de conversa. É esse treino que constrói a base aeróbia: mais vasos, mais mitocôndrias e um coração mais eficiente, com pouco desgaste. Por ser leve, sobra energia para o treino forte da semana e para a força.',
  'leve rodagem base aerobia ritmo de conversa zona 2', 'Seiler 2010; Stöggl & Sperlich 2014')
a('treino', ['o que são as zonas de treino', 'o que é zona de treinamento', 'o que é zona de treino', 'como funcionam as zonas', 'diferença entre z1 z2 z3 z4 z5'],
  'As zonas dividem o esforço em faixas. Z1 e Z2 são leves, dá para conversar. Z3 é moderado, a fala sai em frases curtas. Z4 é o limiar, forte e controlado. Z5 é muito forte, por poucos minutos. As suas zonas saem do seu teste e aparecem no app com o ritmo de cada uma.',
  'zona intensidade faixa', 'Seiler 2010')
a('treino', ['o que é limiar', 'para que serve o treino de limiar', 'o que é ritmo de limiar'],
  'Limiar é o ritmo mais forte que você sustenta de forma estável, esforço 5 a 6 de 10. Na Nexos ele entra em repetições com pausa curta, no estilo norueguês: dá um estímulo aeróbio grande e pesa pouco na recuperação. ' + T,
  'z4 limiar noruegues lactato', 'Casado et al. 2022')
a('treino', ['por que meu treino tem repetições moderadas', 'o que é o treino moderado', 'para que serve o Z3'],
  'O estímulo da semana no programa de base da Nexos é moderado (Z3), em repetições com pausa curta que crescem em número e depois em distância. Moderado controlado treina bem o sistema aeróbio e deixa você inteiro para o resto da semana.',
  'z3 moderado repeticoes piramidal', 'Stöggl & Sperlich 2014')
a('treino', ['para que serve o longão', 'por que fazer treino longo', 'o que é longão'],
  'O longão ensina o corpo a ficar mais tempo correndo: melhora o uso de gordura como energia, fortalece tendões e prepara a cabeça para a distância. Ele sobe aos poucos na sua planilha, sem saltos.',
  'longo rodagem longa domingo')
a('treino', ['para que serve o intervalado', 'o que é tiro', 'por que fazer tiros', 'posso fazer tiro todo dia', 'devo fazer treino de tiro mais vezes'],
  'O intervalado alterna trechos fortes com pausas. Ele aumenta o VO2máx e a velocidade. Na Nexos entra na dose certa e no momento certo do ciclo, porque o treino forte só rende quando a base leve está construída. ' + T,
  'tiros vo2 intervalado z5', 'Helgerud et al. 2007')
a('treino', ['por que tenho dia de descanso', 'posso treinar no dia de folga', 'descanso é importante'],
  'O corpo fica mais forte no descanso, quando se recupera do treino. O dia de folga faz parte do treino. Se sobrar disposição, vale caminhar, alongar ou cuidar do sono. Para trocar um dia, combine com o seu treinador.',
  'folga recuperacao off descansar')
a('treino', ['por que essa semana está mais leve', 'o que é semana de recuperação', 'por que o volume diminuiu'],
  'A planilha da Nexos tem uma semana mais leve a cada 3 ou 4 semanas de carga. Nela o corpo absorve o que treinou e você volta mais forte para o bloco seguinte. Faz parte do plano.',
  'semana leve recuperacao deload regenerativa')
a('treino', ['por que o volume sobe devagar', 'posso aumentar a quilometragem mais rápido', 'quero correr mais'],
  'Coração e pulmão se adaptam em semanas; tendões e ossos levam meses. Por isso a Nexos sobe o volume aos poucos e nenhum treino passa muito do mais longo dos últimos 30 dias. Vontade de correr mais é ótimo sinal: conte ao seu treinador, que ele ajusta a planilha.',
  'aumentar volume quilometragem progressao lesao', 'Frandsen et al. 2025; Nielsen et al. 2014')
a('treino', ['preciso aquecer', 'como aquecer antes de correr', 'para que serve o aquecimento'],
  'Aquecer prepara músculos, articulações e coração para o esforço. Alguns minutos de trote leve e movimentos dinâmicos bastam. O aquecimento do seu treino já vem descrito na planilha.',
  'aquecimento aquecer antes')
a('treino', ['devo alongar antes de correr', 'alongamento antes ou depois', 'alongar ajuda'],
  'Antes de correr, prefira movimentos dinâmicos. Alongamento parado e longo logo antes pode reduzir a força por alguns minutos. Depois do treino ou em outro horário, alongar e fazer mobilidade ajuda a manter a amplitude. O app tem a seção Alongamento e mobilidade.',
  'alongamento mobilidade flexibilidade', 'Behm et al. 2016')
a('treino', ['perdi um treino o que eu faço', 'faltei ao treino', 'posso compensar o treino que perdi'],
  'Acontece, e um treino perdido não apaga o que você construiu. Siga a planilha do dia seguinte, sem dobrar treinos para compensar. No app, marque que não conseguiu fazer: o seu treinador vê e ajusta a semana.',
  'faltar perder compensar')
a('treino', ['como distribuir o ritmo na prova', 'como largar na prova', 'estratégia de prova'],
  'Largue controlado, no ritmo combinado, e deixe para crescer na parte final. Quem sai rápido demais costuma pagar depois. O ritmo da sua prova sai do seu treino e o seu treinador passa a estratégia antes.',
  'prova largada pace estrategia negativo')
a('treino', ['por que o treino diminui antes da prova', 'o que é polimento', 'semana da prova'],
  'Nas semanas antes da prova o volume cai e a intensidade se mantém. Isso se chama polimento: o corpo descansa sem perder a forma e chega inteiro à largada.',
  'taper polimento reduzir prova', 'Bosquet et al. 2007')
a('treino', ['o que é cadência', 'qual a cadência ideal', 'quantos passos por minuto'],
  'Cadência é o número de passos por minuto. Não existe um número certo para todo mundo. Passos um pouco mais curtos e rápidos reduzem a carga em joelho e quadril. O app mostra a sua e tem o Metrônomo para treinar.',
  'passos por minuto passada 180', 'Heiderscheit et al. 2011')
a('treino', ['o que é pace', 'como calcular o pace', 'o que significa ritmo'],
  'Pace é o tempo que você leva para correr 1 km. Correr 5 km em 30 minutos dá um pace de 6:00 por km. Quanto menor o número, mais rápido.',
  'ritmo minutos por km')
a('treino', ['o que é VO2máx', 'para que serve o vo2'],
  'VO2máx é a maior quantidade de oxigênio que o corpo consegue usar no esforço. É um retrato do seu motor aeróbio. Ele melhora com constância, muito volume leve e a dose certa de treino forte.',
  'vo2 consumo oxigenio')
a('treino', ['o que é PSE', 'como dar nota para o esforço', 'percepção de esforço'],
  'PSE é a nota de 0 a 10 que você dá para o esforço do treino: 2 a 3 é leve, 5 a 6 é moderado para forte, 9 a 10 é o máximo. Ela mostra ao treinador como o treino pesou para você naquele dia.',
  'pse esforco nota borg rpe', 'Foster et al. 2001')
a('treino', ['esteira é igual a correr na rua', 'posso fazer o treino na esteira'],
  'Dá para treinar bem na esteira. Como não tem vento, 1% de inclinação aproxima o esforço da rua nos ritmos mais rápidos. Avise no registro que foi na esteira.',
  'esteira rua inclinacao', 'Jones & Doust 1996')
a('treino', ['como correr na subida', 'subida ajuda'],
  'Na subida, encurte o passo, incline o corpo de leve a partir do tornozelo e mantenha o esforço, não o ritmo. Subidas curtas entram no programa da Nexos para ganhar força e técnica.',
  'ladeira morro subir')
a('treino', ['o mais importante é constância', 'falhar um dia atrapalha', 'o que mais faz evoluir'],
  'O que mais faz evoluir é a constância: semanas seguidas de treino valem mais que um treino espetacular. Cada treino feito conta, inclusive os leves.',
  'constancia regularidade frequencia')
a('treino', ['quantas vezes por semana devo correr', 'quantos dias de treino'],
  'Depende do seu momento, da sua rotina e do seu objetivo. No programa de base com 3 dias, cada treino tem uma função: moderado, leve ou progressivo, e longão. ' + T,
  'dias por semana frequencia')
a('treino', ['como respirar correndo', 'respirar pelo nariz ou pela boca'],
  'Respire do jeito que vier natural, por nariz e boca. No treino leve você deve conseguir conversar; se faltar ar, o ritmo está acima do planejado.',
  'respiracao folego ar')
a('treino', ['dor do lado correndo', 'pontada na barriga', 'dor de facão'],
  'A pontada do lado costuma passar ao reduzir o ritmo e respirar fundo e devagar. Evitar refeição grande pouco antes do treino ajuda.',
  'pontada lateral baco')
a('treino', ['o que é Hyrox', 'como é a prova de hyrox'],
  'Hyrox é uma prova com 8 corridas de 1 km, cada uma seguida de uma estação: SkiErg, sled push, sled pull, burpee com salto, remo, farmer\'s carry, afundo com sandbag e wall balls. O app tem a seção Hyrox, com plano de prova e simulados.',
  'hyrox estacoes')
a('treino', ['o que é fartlek', 'treino progressivo o que é'],
  'No progressivo você começa leve e termina mais forte. No fartlek você alterna ritmos de forma mais livre. Os dois ensinam a mudar de marcha sem parar.',
  'progressivo fartlek variacao')

a('treino', ['posso fazer diferente da planilha', 'posso correr mais do que a planilha manda', 'posso fazer mais forte que o treino passou', 'posso trocar o treino', 'posso seguir outro treino da internet'],
  'A sua planilha foi montada para você, com a dose e a ordem certas. O melhor resultado vem de cumprir o que está nela, no ritmo indicado. Se quiser mudar algo, correr mais ou trocar um dia, fale com o seu treinador: ele ajusta com você.',
  'planilha diferente mudar trocar outro treino internet mais forte por conta propria')
a('treino', ['vi um treino diferente na internet', 'um amigo faz outro tipo de treino', 'esse método é melhor que o nosso'],
  'Existem vários métodos de treino, e o que funciona é o que é seguido com constância. Na Nexos, a base é muito volume leve, estímulo controlado, volume subindo aos poucos e força junto com a corrida. O seu plano segue isso e foi montado para o seu momento. Dúvida sobre outro método? Leve para o seu treinador.',
  'metodo outro treino internet amigo comparar programa')
# ---------------- FORÇA ----------------
a('forca', ['treino de força ajuda na corrida', 'por que corredor faz musculação', 'força atrapalha a corrida'],
  'Ajuda muito. A força melhora a economia de corrida, que é gastar menos energia no mesmo ritmo, e reduz o risco de lesão por sobrecarga. Na Nexos, corrida e força andam juntas no mesmo plano.',
  'musculacao forca economia lesao', 'Blagrove et al. 2018; Lauersen et al. 2014')
a('forca', ['quantas repetições devo deixar sobrando', 'preciso ir até a falha', 'o que é repetições sobrando'],
  'Não precisa ir até não aguentar mais. Para ganhar força, parar com algumas repetições sobrando dá resultado parecido, com menos cansaço. Para ganhar massa muscular, terminar perto do limite ajuda um pouco mais. No app, anote quantas ainda conseguiria fazer: é isso que ajusta as suas próximas cargas.',
  'falha rir reserva repeticoes ate a falha', 'Robinson et al. 2024; Refalo et al. 2023')
a('forca', ['como ganhar massa muscular', 'como acontece a hipertrofia'],
  'O músculo cresce com treino de força bem feito e progressivo, proteína suficiente ao longo do dia e sono. O treino dá o estímulo; a comida e o descanso constroem.',
  'hipertrofia massa musculo crescer', 'Morton et al. 2018')
a('forca', ['por que a carga do treino diminuiu', 'semana leve na força'],
  'A força também tem semana leve, depois de algumas semanas de carga. Ela deixa o corpo assimilar o que foi treinado e você volta para subir de novo.',
  'carga leve deload forca')
a('forca', ['quanto pesa a barra', 'peso da barra olimpica'],
  'A barra olímpica pesa cerca de 20 kg. Se ela for pesada para você, use uma barra mais leve e anote a carga total no app.',
  'barra anilha peso')
a('forca', ['o que é pliometria', 'para que servem os saltos'],
  'Pliometria são saltos e movimentos rápidos que treinam a elasticidade de músculos e tendões. Ela deixa a passada mais econômica. Entra na planilha depois de uma base de força.',
  'salto pliometrico reativo')

# ---------------- RECUPERAÇÃO, SONO E CORPO ----------------
a('recuperacao', ['dor muscular depois do treino é normal', 'estou dolorido', 'o que é dor tardia'],
  'Dor muscular espalhada, que aparece de 24 a 72 horas depois de um treino novo ou mais forte, é comum e passa sozinha. Movimento leve, sono e boa alimentação ajudam. Dor em um ponto só, que piora ou muda o seu jeito de andar, é outro caso: registre no check-in e avise o seu treinador.',
  'dolorido doms dor tardia musculo')
a('recuperacao', ['quantas horas devo dormir', 'sono atrapalha o treino'],
  'Adultos precisam de 7 a 9 horas de sono por noite. É dormindo que o corpo se recupera e fixa o que treinou. Dormiu mal uma noite? Treine com calma e conte no check-in, que o seu treinador vê.',
  'dormir sono horas noite', 'Watson et al. 2015')
a('recuperacao', ['o que é VFC', 'o que significa variabilidade da frequência cardíaca'],
  'VFC é a variação de tempo entre um batimento e outro. Quando ela está dentro ou acima da sua faixa normal, o corpo costuma estar recuperado. O app compara cada noite com a sua própria média, que é o jeito certo de ler.',
  'vfc hrv variabilidade', 'Plews et al. 2013')
a('recuperacao', ['frequência cardíaca de repouso', 'fc de repouso alta'],
  'A frequência de repouso é a do corpo parado, de preferência ao acordar. Com o treino ela tende a cair. Vários batimentos acima do seu normal por alguns dias pode ser cansaço, noite ruim ou começo de resfriado: conte ao seu treinador.',
  'fc repouso batimentos')
a('recuperacao', ['posso treinar gripado', 'estou resfriado treino ou não'],
  'Com febre, dor no corpo ou sintomas no peito, descanse e procure atendimento se precisar. Com sintomas leves só de nariz, alguns dias mais calmos costumam bastar. Avise o seu treinador para ele ajustar a planilha.',
  'gripe resfriado febre doente')
a('recuperacao', ['câimbra o que fazer', 'por que dá cãibra'],
  'A câimbra aparece mais com o músculo cansado. Na hora, pare e alongue o músculo com calma. Se for frequente, conte ao seu treinador para ele olhar a carga e a hidratação.',
  'caibra caimbra', 'Schwellnus 2009')
a('recuperacao', ['quando trocar o tênis', 'quantos km dura um tênis'],
  'Não existe número exato. Muitos tênis duram algo entre 500 e 800 km, mas vale mais olhar o desgaste da sola e como ele se comporta. A seção Meus tênis do app conta os quilômetros de cada par.',
  'tenis trocar km durar')
a('recuperacao', ['gelo ou calor depois do treino', 'banho gelado ajuda'],
  'Banho frio pode aliviar a sensação de cansaço depois de treinos duros. Não é obrigatório: sono, comida e treino leve fazem a maior parte da recuperação.',
  'gelo crioterapia banho frio')

# ---------------- SINAIS DE ALERTA (aqui o chat não enfeita) ----------------
a('alerta', ['senti dor no peito', 'falta de ar forte', 'tontura no treino', 'desmaiei', 'palpitação'],
  'Pare o treino agora. Dor ou aperto no peito, falta de ar fora do normal, tontura forte, desmaio ou palpitação precisam de avaliação médica. Se for forte, ligue 192 (SAMU). Depois, avise o seu treinador.',
  'peito desmaio tontura palpitacao coracao emergencia')
a('alerta', ['dor forte no joelho', 'dor que não passa', 'dor aguda correndo', 'estou mancando'],
  'Dor forte, em um ponto só, que não passa ou faz você mancar não é para ser treinada por cima. Pare, registre no check-in com o local da dor e fale com o seu treinador. Ele ajusta o treino e, se precisar, encaminha para um profissional de saúde.',
  'dor joelho canela tornozelo lesao aguda mancar')
a('alerta', ['canelite', 'dor na canela'],
  'Dor na parte de dentro da canela é comum em quem aumentou a carga. Não corra com dor: registre no check-in e avise o seu treinador, que reduz o impacto por uns dias. Se continuar, vale avaliação com profissional de saúde.',
  'canela tibia estresse')
a('alerta', ['posso tomar anti-inflamatório', 'qual remédio tomar', 'que suplemento devo tomar'],
  'Remédio e suplemento eu não indico: isso é com médico ou nutricionista, que conhecem o seu caso. O que eu posso é mostrar os seus dados e explicar o seu treino.',
  'remedio medicamento antiinflamatorio suplemento creatina dose tomar ibuprofeno dipirona paracetamol analgesico relaxante muscular')

# ---------------- NUTRIÇÃO E HIDRATAÇÃO (geral; o caso de cada um é com nutricionista) ----------------
a('nutricao', ['quanto de água devo beber', 'como me hidratar', 'hidratação no treino'],
  'A sua meta de água do dia aparece no app, calculada pelo seu peso e pelo calor. Em treino longo ou quente, beba aos poucos durante e reponha depois. A seção Taxa de suor mostra quanto você perde por hora.',
  'agua hidratar beber sede', 'Sawka et al. 2007')
a('nutricao', ['o que comer antes de correr', 'posso correr em jejum', 'café da manhã antes do treino'],
  'Antes do treino, comida leve e com carboidrato, como pão, fruta ou tapioca, com tempo para digerir. Treino curto e leve em jejum funciona para algumas pessoas; treino forte ou longo pede energia. O plano alimentar de cada um é com nutricionista.',
  'comer antes jejum cafe pre treino', 'Thomas, Erdman & Burke 2016')
a('nutricao', ['preciso de gel', 'quando usar gel de carboidrato', 'o que comer durante o longão'],
  'Em treinos acima de 60 a 90 minutos, repor carboidrato durante ajuda a manter o ritmo: gel, banana ou bebida esportiva. Teste sempre no treino, nunca pela primeira vez na prova.',
  'gel carboidrato durante longo', 'Thomas, Erdman & Burke 2016')
a('nutricao', ['o que comer depois do treino', 'pós-treino'],
  'Depois do treino, uma refeição com carboidrato e proteína ajuda a repor energia e recuperar o músculo. Comida de verdade resolve: arroz, feijão, ovo, frango, fruta.',
  'depois pos treino proteina recuperar')
a('nutricao', ['café ajuda na corrida', 'cafeína melhora o desempenho'],
  'A cafeína pode melhorar o desempenho em provas e treinos fortes. Cada pessoa reage de um jeito, e tarde do dia ela atrapalha o sono. Teste em treino e converse com nutricionista sobre a dose.',
  'cafe cafeina', 'Guest et al. 2021')
a('nutricao', ['correr emagrece', 'como perder peso correndo'],
  'A corrida ajuda no gasto de energia, na saúde e no humor. O peso depende do conjunto: treino, alimentação e sono, com paciência. Para o plano alimentar, procure nutricionista. Aqui eu acompanho a sua evolução no treino.',
  'emagrecer peso gordura')
a('nutricao', ['o que são eletrólitos', 'preciso de sal no treino'],
  'Eletrólitos são minerais como sódio e potássio, que saem no suor e ajudam músculo e nervo a funcionar. Em treino longo e quente, repor sódio junto com a água ajuda.',
  'sal sodio potassio isotonico')

# ---------------- MENTE, MOTIVAÇÃO E PSICOLOGIA (informação geral, sem diagnóstico) ----------------
a('mente', ['estou sem motivação para treinar', 'não tenho vontade de treinar', 'estou desanimado'],
  'Motivação vai e volta para todo mundo. O que mantém o treino é o hábito: combine um horário fixo, deixe a roupa separada e comece só pelos primeiros 10 minutos. Quase sempre a vontade aparece depois que você começa. Você já chegou até aqui, e isso conta.',
  'motivacao vontade animo desanimo preguica')
a('mente', ['como criar um hábito', 'como manter a rotina', 'como ter disciplina'],
  'Hábito se forma com repetição no mesmo contexto: mesmo horário, mesmo lugar, um gatilho claro. Comece pequeno e não quebre a sequência. O Caderno do atleta, no app, marca os seus hábitos dia a dia.',
  'habito rotina disciplina consistencia', 'Lally et al. 2010')
a('mente', ['fico nervoso antes da prova', 'ansiedade antes de correr', 'medo de prova'],
  'Frio na barriga antes da prova é o corpo se preparando, e acontece com atletas de todos os níveis. Respire devagar, repasse o plano que o seu treinador passou e pense só no primeiro quilômetro. Você treinou para isso.',
  'ansiedade nervoso prova medo frio na barriga')
a('mente', ['estou ansioso', 'como lidar com a ansiedade', 'estou estressado'],
  'Respirar devagar por alguns minutos, soltando o ar mais longo do que puxa, ajuda a acalmar. Movimento, sono e conversar com alguém de confiança também. O app tem a seção Meditação. Se a ansiedade estiver atrapalhando a sua rotina, vale procurar um psicólogo: cuidar da mente é treino também.',
  'ansiedade estresse nervoso preocupado respirar')
a('mente', ['estou triste', 'estou me sentindo mal', 'não estou bem'],
  'Sinto muito que hoje esteja pesado. Dias assim fazem parte, e falar ajuda: procure alguém de confiança e, se quiser, conte ao seu treinador. Se essa tristeza durar ou estiver difícil de carregar, procure um psicólogo ou um médico. Se precisar conversar agora, o CVV atende de graça no 188, a qualquer hora.',
  'triste tristeza mal sozinho chorar depressao')
a('mente', ['penso em me machucar', 'não quero mais viver', 'quero morrer', 'suicídio'],
  'Você importa, e não precisa passar por isso sozinho. Fale agora com alguém: o CVV atende de graça no 188, 24 horas, e pelo chat em cvv.org.br. Em emergência, ligue 192 (SAMU). Se puder, chame uma pessoa de confiança para ficar com você.',
  'suicidio morrer machucar viver')
a('mente', ['como ter mais foco', 'não consigo me concentrar', 'como parar de procrastinar'],
  'Separe uma tarefa só, tire o celular de perto e trabalhe em um bloco curto, de 25 minutos, com pausa depois. Começar é a parte mais difícil. A aba Foco do Caderno do atleta marca esses blocos para você.',
  'foco concentracao procrastinar pomodoro atencao')
a('mente', ['como ter mais confiança', 'acho que não sou capaz', 'tenho medo de não conseguir'],
  'Confiança vem de prova concreta, e você já tem: cada treino registrado no app é uma. Olhe o que fazia há alguns meses e o que faz hoje. O próximo passo é só o treino de hoje.',
  'confianca autoestima capaz conseguir inseguro')
a('mente', ['me comparo com os outros', 'todo mundo corre mais rápido que eu'],
  'Cada pessoa tem um corpo, uma rotina e um tempo de treino. A comparação que vale é com você de alguns meses atrás, e é essa que o app mostra em Evolução.',
  'comparar outros lento rapido')
a('mente', ['como dormir melhor', 'não consigo dormir', 'insônia'],
  'Ajuda manter o mesmo horário de deitar e levantar, quarto escuro e fresco, pouca tela e nada de cafeína no fim do dia. Se a dificuldade para dormir durar semanas, vale conversar com um médico.',
  'dormir insonia sono melhor higiene', 'Irish et al. 2015')
a('mente', ['para que serve meditar', 'meditação funciona'],
  'Meditar é treinar a atenção. Alguns minutos por dia ajudam a reduzir o estresse e a perceber melhor o corpo. O app tem a seção Meditação, com práticas guiadas.',
  'meditar meditacao atencao plena mindfulness', 'Goyal et al. 2014')
a('mente', ['como lidar com um treino ruim', 'o treino de hoje foi péssimo', 'fui mal no treino'],
  'Treino difícil também treina. O corpo oscila com sono, calor, trabalho e alimentação, e um dia mais pesado não muda a sua evolução. Anote como foi no check-in, descanse e siga a planilha.',
  'treino ruim pessimo mal fracasso')
a('mente', ['o que é resiliência', 'como ser mais forte mentalmente'],
  'Resiliência é a capacidade de se recompor depois de uma dificuldade. Ela se treina como o corpo: em doses pequenas, com constância e descanso. Cada treino que você cumpre num dia difícil é uma repetição disso.',
  'resiliencia mental forca mente')
a('mente', ['para que serve escrever um diário', 'journaling ajuda'],
  'Escrever organiza o que está na cabeça e ajuda a perceber padrões. No Caderno do atleta, cada anotação pode ficar só para você ou aberta ao seu treinador.',
  'diario escrever journaling', 'Pennebaker 1997')

# ---------------- COTIDIANO ----------------
a('cotidiano', ['como organizar minha semana', 'como arrumar tempo para treinar', 'não tenho tempo'],
  'Trate o treino como compromisso: escolha os dias e horários no começo da semana e deixe tudo pronto na véspera. No Caderno do atleta você define até três prioridades por dia, e o treino pode ser uma delas.',
  'organizar tempo agenda semana rotina')
a('cotidiano', ['trabalho sentado o dia todo', 'ficar sentado faz mal', 'dor nas costas no trabalho'],
  'Levantar por alguns minutos a cada hora, andar um pouco e mudar de posição já faz diferença. A Pausa para alongar, no app, lembra você. Dor nas costas que persiste merece avaliação de um profissional de saúde.',
  'sentado escritorio postura costas pausa')
a('cotidiano', ['como acordar cedo para treinar', 'não consigo acordar cedo'],
  'Durma mais cedo na véspera, deixe a roupa e o tênis separados e levante no primeiro toque do despertador. Depois de duas ou três semanas o corpo acostuma com o horário.',
  'acordar cedo madrugar manha')
a('cotidiano', ['quantos passos por dia', 'caminhar faz bem'],
  'Caminhar no dia a dia soma saúde ao seu treino. Mais passos estão ligados a menor risco de doenças, e o ganho aparece bem antes dos 10 mil.',
  'passos caminhar caminhada', 'Paluch et al. 2022')
a('cotidiano', ['como beber mais água', 'esqueço de beber água'],
  'Deixe uma garrafa à vista, beba um copo em horários fixos, como ao acordar e nas refeições, e ligue os lembretes de água do app.',
  'agua esquecer garrafa lembrete')
a('cotidiano', ['como estudar melhor', 'como aprender mais rápido', 'como memorizar'],
  'Aprende-se melhor testando a si mesmo do que relendo: feche o material e tente lembrar. Divida o estudo em sessões curtas, espaçadas ao longo dos dias, e durma bem, porque a memória se fixa no sono.',
  'estudar aprender memorizar prova escola', 'Dunlosky et al. 2013')
a('cotidiano', ['como economizar dinheiro', 'como organizar as finanças'],
  'O começo é anotar tudo o que entra e sai por um mês. Depois, separe um valor fixo logo que receber, antes de gastar. Pequeno e constante funciona, como no treino.',
  'dinheiro economizar financas poupar')
a('cotidiano', ['como reduzir o uso do celular', 'passo muito tempo no celular'],
  'Tire as notificações que não importam, deixe o celular longe na hora de dormir e de treinar e defina horários para as redes. Trocar o tempo de tela por uma caminhada curta já muda o dia.',
  'celular tela redes sociais vicio')
a('cotidiano', ['bom dia', 'boa tarde', 'boa noite', 'oi', 'olá', 'e aí'],
  'Olá! Eu sou o chat da Nexos. Posso ler os seus números do app e explicar o seu treino. Pergunte, por exemplo, qual é o treino de hoje ou como está a sua semana.',
  'oi ola saudacao')
a('cotidiano', ['obrigado', 'valeu', 'muito obrigado'],
  'De nada! Bom treino. Treine para a vida.', 'agradecer')
a('cotidiano', ['quem é você', 'você é uma pessoa', 'você é uma inteligência artificial', 'como você funciona'],
  'Eu sou o chat da Nexos, o próprio app conversando com você. Leio os seus dados do aplicativo e respondo com uma base de conhecimento montada pela equipe da Nexos. Não substituo o seu treinador: quando a pergunta for com ele, eu aviso.',
  'quem e voce robo ia')
a('cotidiano', ['quem são os treinadores', 'quem criou a nexos', 'de onde vem o nome nexos'],
  'A Nexos foi criada pelos professores Orlando e Gabriel, amigos desde a infância. Orlando trazia o treinamento de força e Gabriel, a corrida. O nome vem de nexus, palavra latina para laço, ligação: ligar a força à corrida e o treino à vida.',
  'nexos nome origem orlando gabriel nexus')

# ---------------- CONHECIMENTOS GERAIS: corpo humano e ciência ----------------
a('ciencia', ['como o coração funciona', 'por que o coração bate mais rápido no exercício'],
  'O coração é uma bomba muscular que manda sangue com oxigênio para o corpo. No exercício os músculos pedem mais oxigênio, e ele bate mais rápido e mais forte para entregar. Com o treino, cada batida passa a mandar mais sangue.',
  'coracao batimento sangue')
a('ciencia', ['o que é lactato', 'ácido lático causa dor'],
  'O lactato é produzido quando o corpo usa carboidrato rápido como energia. Ele não é vilão: o próprio corpo o reaproveita como combustível. A dor dos dias seguintes vem de pequenos danos no músculo, não do lactato.',
  'lactato acido latico', 'Brooks 2018')
a('ciencia', ['o que é mitocôndria', 'de onde vem a energia do músculo', 'o que é ATP'],
  'A energia do músculo vem do ATP, uma molécula que as células produzem. A maior parte é feita nas mitocôndrias, as usinas da célula, usando oxigênio. O treino leve aumenta o número de mitocôndrias.',
  'mitocondria atp energia celula')
a('ciencia', ['por que suamos', 'para que serve o suor'],
  'O suor resfria o corpo: quando evapora da pele, leva calor embora. No calor úmido, como em São Luís, ele evapora menos, e por isso a sensação é mais pesada e a hidratação pesa mais.',
  'suor suar calor temperatura')
a('ciencia', ['quantos ossos tem o corpo humano', 'quantos músculos temos'],
  'Um adulto tem 206 ossos e mais de 600 músculos. O maior osso é o fêmur, na coxa, e o maior músculo é o glúteo máximo.',
  'ossos musculos corpo humano')
a('ciencia', ['o que é um tendão', 'diferença entre tendão e ligamento'],
  'O tendão liga o músculo ao osso; o ligamento liga um osso a outro. Os dois se adaptam ao treino, mas bem mais devagar que o músculo. É por isso que a carga sobe aos poucos.',
  'tendao ligamento aquiles')
a('ciencia', ['o que é metabolismo', 'como o corpo gasta energia'],
  'Metabolismo é o conjunto das reações que mantêm o corpo vivo. A maior parte da energia do dia é gasta em repouso, para manter os órgãos funcionando; o resto vai para o movimento e a digestão.',
  'metabolismo calorias gasto')
a('ciencia', ['o que é gravidade', 'por que as coisas caem'],
  'Gravidade é a atração entre tudo o que tem massa. A Terra puxa você para o centro dela, e é isso que dá peso. Ela também segura a Lua em órbita e os planetas em volta do Sol.',
  'gravidade newton einstein peso')
a('ciencia', ['o que é um buraco negro', 'como se forma um buraco negro'],
  'Um buraco negro é uma região com tanta massa concentrada que nem a luz escapa dela. Muitos nascem do colapso de estrelas muito grandes. A fronteira de onde não se volta se chama horizonte de eventos.',
  'buraco negro estrela horizonte de eventos')
a('ciencia', ['o que foi o Big Bang', 'como o universo começou', 'qual a idade do universo'],
  'O Big Bang é o modelo que descreve o começo do universo: há cerca de 13,8 bilhões de anos, tudo estava concentrado, muito quente e denso, e desde então o espaço se expande.',
  'big bang universo origem idade', 'Planck Collaboration 2020')
a('ciencia', ['qual a distância da Terra ao Sol', 'quanto tempo a luz do Sol leva para chegar'],
  'A Terra fica a cerca de 150 milhões de quilômetros do Sol. A luz leva pouco mais de 8 minutos para fazer esse caminho.',
  'sol terra distancia luz')
a('ciencia', ['o que é fotossíntese'],
  'Fotossíntese é o processo em que plantas e algas usam luz, água e gás carbônico para produzir açúcar e liberar oxigênio. É dela que vem quase todo o oxigênio que respiramos.',
  'planta oxigenio luz')
a('ciencia', ['o que é DNA', 'para que serve o DNA'],
  'O DNA é a molécula que guarda as instruções para construir e manter um ser vivo. Ele fica dentro das células e passa de pais para filhos.',
  'dna genetica gene')
a('ciencia', ['por que o céu é azul'],
  'A luz do Sol é feita de várias cores. Ao atravessar o ar, o azul se espalha muito mais que o vermelho, e por isso vemos o céu azul durante o dia.',
  'ceu azul luz')
a('ciencia', ['a que temperatura a água ferve', 'ponto de ebulição da água'],
  'No nível do mar, a água ferve a 100 °C e congela a 0 °C. Em lugares altos ela ferve a uma temperatura menor, porque a pressão do ar é mais baixa.',
  'agua ferver congelar temperatura')

# ---------------- CONHECIMENTOS GERAIS: história, língua, números ----------------
a('geral', ['de onde vem a maratona', 'por que a maratona tem 42 km', 'qual a distância da maratona'],
  'A maratona tem 42,195 km. O nome lembra a lenda do mensageiro grego que teria corrido da planície de Maratona até Atenas, em 490 a.C. A distância atual foi usada nos Jogos de Londres de 1908 e oficializada em 1921.',
  'maratona 42 km historia atenas')
a('geral', ['quanto tem a meia maratona', 'qual a distância da meia'],
  'A meia maratona tem 21,0975 km, metade da maratona.', 'meia maratona 21 km')
a('geral', ['quando começaram as olimpíadas', 'origem dos jogos olímpicos'],
  'Os Jogos Olímpicos nasceram na Grécia antiga, em Olímpia, com registro desde 776 a.C. Os Jogos modernos começaram em Atenas, em 1896.',
  'olimpiadas jogos olimpicos grecia')
a('geral', ['quem foi Platão', 'o que era a Academia de Platão'],
  'Platão foi um filósofo grego, aluno de Sócrates e mestre de Aristóteles. Por volta de 387 a.C., fundou em Atenas a Academia, uma das primeiras escolas de estudos superiores do Ocidente.',
  'platao academia filosofia socrates')
a('geral', ['quem foi Tito Lívio'],
  'Tito Lívio foi um historiador romano, nascido em 59 a.C. Escreveu uma longa história de Roma desde a fundação da cidade. É dele o relato sobre o fim da servidão por dívida ligada à palavra nexus.',
  'tito livio roma historiador')
a('geral', ['quem foi Henry Miller', 'do que fala o livro Nexus'],
  'Henry Miller foi um escritor americano do século vinte. Nexus é o último volume da trilogia em que ele relembra os anos difíceis em Nova York, antes de partir para Paris.',
  'henry miller nexus livro')
a('geral', ['como calcular porcentagem', 'quanto é 10 por cento'],
  'Para achar uma porcentagem, multiplique o valor pela taxa e divida por 100. Dez por cento de 80 é 80 × 10 ÷ 100 = 8.',
  'porcentagem por cento matematica calculo')
a('geral', ['como calcular a velocidade média', 'como transformar pace em km por hora'],
  'Velocidade média é a distância dividida pelo tempo. Para passar de pace para km/h, divida 60 pelo pace em minutos: 6:00 por km dá 10 km/h; 5:00 por km dá 12 km/h.',
  'velocidade media km/h pace matematica')
a('geral', ['qual a capital do Maranhão', 'onde fica São Luís'],
  'A capital do Maranhão é São Luís, que fica numa ilha no litoral norte do estado. Foi fundada em 1612 e tem o centro histórico reconhecido como Patrimônio Mundial pela Unesco.',
  'sao luis maranhao capital')
a('geral', ['qual a diferença entre mas e mais', 'quando usar mas ou mais'],
  '"Mas" indica oposição, como "porém": queria treinar, mas choveu. "Mais" indica quantidade: quero correr mais.',
  'mas mais portugues gramatica')
a('geral', ['qual a diferença entre a e há', 'quando usar há'],
  '"Há" fala de tempo que já passou ou de existir: treino há dois anos. "A" fala de tempo futuro ou distância: a prova é daqui a dois meses.',
  'ha a portugues gramatica tempo')
a('geral', ['o que significa nexus', 'o que quer dizer nexus'],
  'Nexus é uma palavra latina que quer dizer laço, ligação. Vem do verbo nectere, atar. É dela que vem o nome Nexos.',
  'nexus latim significado')

# ================= SEGUNDA LEVA =================
a('treino', ['quanto tempo para ver resultado', 'em quanto tempo eu melhoro', 'demora para evoluir'],
  'Os primeiros sinais aparecem em 3 a 6 semanas: o mesmo ritmo fica mais fácil e a recuperação melhora. Mudanças maiores vêm em meses, com constância. Cada semana cumprida soma.',
  'resultado demora tempo melhorar quando')
a('treino', ['posso treinar na chuva', 'correr na chuva faz mal'],
  'Pode. Chuva leve refresca e o treino costuma render bem. Cuidado com piso liso e poças, use roupa clara ou refletiva e troque a roupa molhada logo depois. Com raios, espere passar.',
  'chuva chovendo molhado raio')
a('treino', ['melhor horário para correr', 'correr de manhã ou à noite', 'que horas treinar no calor'],
  'O melhor horário é o que você consegue manter. Em São Luís, cedo da manhã e no fim da tarde são mais frescos e o treino rende mais. A Leitura do tempo, no app, mostra como está o calor na sua hora.',
  'horario manha noite tarde calor sol')
a('treino', ['o que é ritmo de conversa', 'como saber se estou no ritmo leve'],
  'Ritmo de conversa é aquele em que você consegue falar frases inteiras sem perder o fôlego. É o teste mais simples para saber se o treino leve está leve de verdade.',
  'ritmo conversa falar leve teste')
a('treino', ['por que desaquecer', 'para que serve o trote no final', 'soltar no final do treino'],
  'Os minutos leves no fim baixam os batimentos aos poucos e ajudam o corpo a sair do esforço forte. Fazem parte do treino.',
  'desaquecimento soltar trote final volta a calma')
a('treino', ['o que são educativos de corrida', 'para que serve educativo'],
  'Educativos são exercícios curtos de técnica, como skipping e dribling. Eles treinam coordenação e uma passada mais eficiente. Entram no aquecimento quando a sua planilha pede.',
  'educativo tecnica skipping dribling coordenacao')
a('treino', ['como voltar a correr depois de parar', 'fiquei parado e quero voltar', 'voltar de férias'],
  'A volta é mais rápida do que o começo, porque o corpo guarda parte do que treinou. Recomece abaixo de onde parou e suba aos poucos. Conte ao seu treinador quanto tempo ficou parado, e a planilha recomeça do ponto certo.',
  'voltar retorno parado ferias destreino', 'Mujika & Padilla 2000')
a('treino', ['o que é overtraining', 'posso treinar demais', 'treino em excesso'],
  'Treinar mais do que o corpo recupera, por muito tempo, derruba o rendimento, o sono e o humor. A planilha da Nexos evita isso com semanas leves e volume que sobe devagar. Cansaço que não passa? Conte no check-in.',
  'overtraining excesso demais exausto', 'Meeusen et al. 2013')
a('treino', ['dicas para a primeira prova', 'vou correr minha primeira corrida', 'o que fazer no dia da prova'],
  'Na primeira prova, nada de novidade: use o tênis e a roupa dos treinos, coma o que já conhece e chegue cedo. Largue mais atrás, sem pressa, e aproveite. O plano de ritmo é o que o seu treinador passou.',
  'primeira prova estreia dia da prova dicas')
a('treino', ['o que levar para a prova', 'checklist da corrida'],
  'Número de peito e alfinetes, tênis e roupa já usados em treino, relógio carregado, água, documento, protetor solar e uma muda de roupa para depois.',
  'levar prova kit checklist numero')
a('treino', ['tênis com placa de carbono vale a pena', 'preciso de tênis caro'],
  'Tênis com placa pode ajudar em prova, mas não substitui treino. Para o dia a dia, o melhor tênis é o confortável para você. A constância faz mais diferença que o equipamento.',
  'tenis placa carbono caro equipamento', 'Hoogkamer et al. 2018')
a('treino', ['minha pisada é pronada', 'preciso de tênis para pisada'],
  'A pisada de cada pessoa é diferente, e isso por si só não é problema. Na escolha do tênis, o conforto é o melhor guia. Se tiver dor, registre no check-in. A Análise biomecânica do app mostra a sua passada.',
  'pisada pronada supinada neutra', 'Nigg et al. 2015')
a('treino', ['posso correr todo dia', 'correr todos os dias faz mal'],
  'O corpo precisa de dias leves e de descanso para absorver o treino. Por isso a sua planilha alterna os estímulos. Para mudar o número de dias, fale com o seu treinador.',
  'todo dia todos os dias diario frequencia')
a('treino', ['por que meu coração dispara no calor', 'no calor fico mais lento', 'calor atrapalha a corrida'],
  'No calor o corpo manda mais sangue para a pele para se resfriar, e o coração bate mais para o mesmo ritmo. Correr um pouco mais devagar nesses dias é o certo, e o treino vale igual. O app ajusta o ritmo pelo calor.',
  'calor quente lento batimento umidade')
a('saude', ['tenho pressão alta posso correr', 'sou diabético posso treinar', 'tenho problema de coração'],
  'Exercício costuma fazer parte do cuidado, mas quem libera e orienta é o seu médico. Mantenha a sua ficha de saúde atualizada no app e avise o seu treinador, que ele adapta o treino.',
  'pressao alta hipertensao diabetes cardiaco doenca medico')
a('saude', ['estou grávida posso treinar', 'treino na gravidez', 'voltar a treinar depois do parto'],
  'Na gestação e no pós-parto o treino muda, e a liberação é do seu médico. O app tem a seção de cuidados na gestação, pós-parto e menopausa. Avise o seu treinador para ele ajustar a planilha.',
  'gravida gestante gravidez parto pos-parto')
a('saude', ['menstruação atrapalha o treino', 'posso treinar menstruada', 'tpm e corrida'],
  'Pode treinar. Cada mulher sente o ciclo de um jeito, e alguns dias pedem mais calma. Registrar o ciclo no app ajuda você e o seu treinador a entenderem o seu padrão.',
  'menstruacao ciclo tpm colica', 'McNulty et al. 2020')
a('saude', ['álcool atrapalha o treino', 'posso beber cerveja', 'bebida e corrida'],
  'O álcool atrapalha o sono, a hidratação e a recuperação do músculo. Quanto menos e mais longe do treino forte e da prova, melhor.',
  'alcool cerveja bebida beber vinho')
a('saude', ['preciso usar protetor solar para correr', 'correr no sol'],
  'Sim. Protetor solar, boné ou viseira e óculos protegem a pele e os olhos. Nos horários de sol forte, prefira sombra ou outro horário.',
  'protetor solar sol pele bone')
a('saude', ['como evitar assadura', 'bolha no pé o que fazer', 'unha preta de corredor'],
  'Assadura e bolha vêm do atrito. Ajudam roupa sem costura grossa, meia de tecido técnico, tênis com folga de um dedo na frente e pomada ou vaselina nos pontos de atrito em treinos longos.',
  'assadura bolha atrito unha meia')
a('mente', ['tenho vergonha de correr devagar', 'tenho vergonha de correr na rua', 'acho que vão rir de mim'],
  'Quem está na rua correndo já ganhou de quem ficou em casa. Corredor nenhum repara no ritmo do outro: repara que você está ali. O seu treino leve é exatamente o que constrói o resultado.',
  'vergonha timidez medo julgamento rir')
a('mente', ['estou me cobrando demais', 'nunca acho que está bom', 'sou muito exigente comigo'],
  'Querer evoluir é bom; se castigar não ajuda. Troque "eu devia ter feito mais" por "o que eu fiz hoje?". Evolução é a soma de dias comuns bem feitos.',
  'cobranca autocobranca exigente perfeccionismo culpa')
a('mente', ['estou esgotado mentalmente', 'cansaço mental', 'estou sobrecarregado'],
  'Quando a cabeça está cheia, o corpo sente junto. Dormir, comer bem e fazer o treino leve do dia já ajudam. Se o cansaço mental estiver constante, conte ao seu treinador e pense em conversar com um psicólogo.',
  'esgotado mental sobrecarregado burnout cabeca cheia')
a('mente', ['como comemorar minhas conquistas', 'bati minha meta e agora'],
  'Comemore de verdade: conte para alguém, compartilhe o card da corrida e guarde a lembrança. Reconhecer o que você conquistou dá força para a próxima meta.',
  'comemorar conquista meta vitoria')
a('mente', ['tenho medo de correr sozinho na rua', 'é seguro correr sozinha'],
  'Prefira lugares movimentados e iluminados, avise alguém do trajeto e evite fone alto. O app tem a Corrida segura, que manda um link ao vivo do seu percurso para quem você escolher.',
  'medo seguranca sozinho sozinha rua assalto')
a('mente', ['o que é estoicismo', 'quem foram os estoicos'],
  'O estoicismo é uma filosofia antiga que ensina a separar o que depende de você do que não depende, e a cuidar do primeiro. No treino: o clima não é com você; o esforço de hoje é.',
  'estoicismo estoico seneca marco aurelio epicteto filosofia')
a('cotidiano', ['como lavar o tênis', 'posso lavar o tênis na máquina'],
  'Lave à mão, com água fria, sabão neutro e uma escova macia. Tire a palmilha e os cadarços e seque à sombra. Máquina e sol forte estragam a espuma.',
  'lavar tenis limpar secar')
a('cotidiano', ['como dormir na véspera da prova', 'não consigo dormir antes da prova'],
  'É comum dormir pior na véspera, e isso quase não afeta a prova. O que mais conta é o sono das noites anteriores. Deixe tudo separado, deite no horário de sempre e não se cobre.',
  'vespera prova dormir noite anterior')
a('cotidiano', ['o que é uma caloria', 'o que são carboidratos proteínas e gorduras'],
  'Caloria é a unidade de energia dos alimentos. Carboidrato é o combustível mais rápido, gordura é a reserva maior e proteína constrói e repara os tecidos, como o músculo.',
  'caloria carboidrato proteina gordura macronutriente')
a('geral', ['qual a capital da França'], 'A capital da França é Paris.', 'franca paris capital')
a('geral', ['qual a capital do Brasil', 'quantos estados tem o Brasil'],
  'A capital do Brasil é Brasília. O país tem 26 estados e o Distrito Federal.', 'brasil brasilia estados capital')
a('geral', ['quando foi a independência do Brasil', 'quem descobriu o Brasil'],
  'A frota de Pedro Álvares Cabral chegou ao Brasil em 22 de abril de 1500. A independência foi proclamada em 7 de setembro de 1822.',
  'brasil independencia cabral 1500 1822 historia')
a('geral', ['quantos planetas tem o sistema solar', 'qual o maior planeta'],
  'O Sistema Solar tem oito planetas: Mercúrio, Vênus, Terra, Marte, Júpiter, Saturno, Urano e Netuno. O maior é Júpiter.',
  'planetas sistema solar jupiter')
a('geral', ['qual a velocidade da luz', 'o que é um ano-luz'],
  'A luz viaja a cerca de 300 mil quilômetros por segundo no vácuo. Ano-luz é a distância que ela percorre em um ano, perto de 9,5 trilhões de quilômetros.',
  'velocidade luz ano-luz')
a('geral', ['quantos oceanos existem', 'qual o maior oceano'],
  'São cinco oceanos: Pacífico, Atlântico, Índico, Antártico e Ártico. O maior é o Pacífico.', 'oceano pacifico atlantico')
a('geral', ['quanto é uma milha em km', 'converter milhas para quilômetros'],
  'Uma milha tem cerca de 1,609 km. Dez milhas dão 16,09 km, e a maratona tem 26,2 milhas.', 'milha milhas km converter')
a('geral', ['teorema de Pitágoras', 'como calcular a hipotenusa'],
  'Num triângulo retângulo, o quadrado da hipotenusa é a soma dos quadrados dos catetos: a² = b² + c². Com catetos 3 e 4, a hipotenusa é 5.',
  'pitagoras hipotenusa cateto triangulo matematica')
a('geral', ['como calcular a área do círculo', 'quanto vale pi'],
  'A área do círculo é π vezes o raio ao quadrado. O π vale cerca de 3,1416.', 'area circulo pi raio matematica')
a('geral', ['quem escreveu Dom Casmurro', 'quem foi Machado de Assis'],
  'Dom Casmurro é de Machado de Assis, publicado em 1899. Machado nasceu no Rio de Janeiro em 1839 e é considerado o maior nome da literatura brasileira.',
  'machado de assis dom casmurro literatura')
a('geral', ['quem foi Sócrates', 'o que Sócrates dizia'],
  'Sócrates foi um filósofo de Atenas, do século V a.C. Não deixou nada escrito: o que sabemos vem de alunos como Platão. É ligada a ele a ideia de que saber começa por reconhecer o que não se sabe.',
  'socrates filosofia atenas')
a('geral', ['o que Aristóteles dizia sobre o hábito', 'quem foi Aristóteles'],
  'Aristóteles foi um filósofo grego, aluno de Platão. Para ele, a virtude se forma pela prática: tornamo-nos justos praticando atos justos. Vale para o treino.',
  'aristoteles habito virtude filosofia')
a('geral', ['como se diz corrida em inglês', 'como se fala treino em inglês'],
  'Corrida é "running" (a atividade) ou "race" (a prova). Treino é "training" ou "workout".', 'ingles traducao running race')
a('ciencia', ['o que é o sistema imunológico', 'exercício melhora a imunidade'],
  'O sistema imunológico é a defesa do corpo contra vírus e bactérias. Exercício regular e moderado, sono e boa alimentação ajudam essa defesa a funcionar bem.',
  'imunidade imunologico defesa', 'Nieman & Wentz 2019')
a('ciencia', ['por que sentimos sede', 'o que acontece quando desidrato'],
  'A sede é o aviso do corpo de que falta água. Com pouca água o sangue fica mais concentrado, o coração trabalha mais e o rendimento cai. Por isso a hidratação aparece no seu app todo dia.',
  'sede desidratacao desidratar')
a('ciencia', ['o que é endorfina', 'por que me sinto bem depois de correr'],
  'Depois do exercício o corpo libera substâncias ligadas ao bem-estar, como endorfinas e endocanabinoides. É delas a sensação boa depois de uma corrida.',
  'endorfina bem-estar prazer humor', 'Fuss et al. 2015')

a('recuperacao', ['estou muito cansado depois do treino', 'cansaço depois do exercício é normal', 'estou exausto hoje'],
  'Cansaço depois do treino é esperado: é o corpo pedindo o que precisa para ficar mais forte. Água, comida e uma boa noite de sono resolvem na maioria das vezes. Se o cansaço durar vários dias, registre no check-in, que o seu treinador ajusta a carga.',
  'cansado cansaco exausto fadiga muito cansado')
a('app', ['o app travou', 'o aplicativo fechou sozinho', 'o app saiu da minha conta', 'o app está com erro'],
  'Feche o app e abra de novo: ele busca a versão mais nova sozinho. Se pedir, entre outra vez com o seu e-mail e senha. Continuando o erro, mande uma mensagem para a equipe dizendo em que tela aconteceu.',
  'travou travado erro bug saiu sozinho fechou tela branca nao abre')
a('treino', ['dormi mal posso treinar', 'posso treinar tendo dormido pouco', 'dormi mal e tenho treino hoje', 'dormi pouco treino mesmo assim'],
  'Uma noite ruim acontece. Se o treino do dia for leve, pode fazer com calma. Se for forte, avise o seu treinador pelo check-in antes: ele decide se mantém ou troca. Hoje à noite, priorize o sono.',
  'dormi mal pouco sono treinar mesmo assim noite ruim')

a('mente', ['tenho medo de não aguentar o treino', 'acho que não vou conseguir fazer o treino de hoje', 'e se eu não aguentar o ritmo'],
  'Os ritmos da sua planilha foram calculados para o seu momento, então o treino cabe em você. Comece pelo aquecimento e avance uma parte de cada vez. Se no dia o corpo não responder, faça o que der e conte no check-in: o seu treinador ajusta.',
  'medo aguentar conseguir ritmo treino dificil inseguro')

a('geral', ['você é burro', 'você não entendeu', 'não foi isso que eu perguntei', 'resposta errada', 'você não sabe de nada'],
  'Desculpe, eu não entendi direito. Diga de outro jeito, com outras palavras, que eu tento de novo. Se preferir, o seu treinador responde na Conversa.',
  'burro errado nao entendeu nada a ver idiota inutil ruim')

# ================= TIPOS DE TREINO (explicação geral; a dose de cada um é a da planilha) =================
PL = ' Na sua planilha, a quantidade, o ritmo e a pausa são os que o seu treinador definiu para você.'
a('treino', ['o que é treino de VO2', 'para que serve o treino de VO2', 'o que é treino de VO2máx', 'treino em Z5'],
  'Treino de VO2máx são repetições fortes, em geral de 2 a 5 minutos, com pausa para recuperar entre elas. Serve para aumentar o seu VO2máx, que é a quantidade de oxigênio que o corpo consegue usar: o motor fica maior e os ritmos de antes ficam mais fáceis.' + PL,
  'vo2 vo2max z5 forte repeticoes tiros longos serve', 'Billat 2001; Buchheit & Laursen 2013')
a('treino', ['o que é treino de tiro', 'para que servem os tiros', 'o que são tiros', 'o que é treino de velocidade'],
  'Tiro é um trecho curto e rápido, repetido várias vezes com pausa entre um e outro. Serve para ganhar velocidade, melhorar a técnica em ritmo alto e deixar a passada mais econômica.' + PL,
  'tiro tiros velocidade curto rapido repeticao serve')
a('treino', ['o que é treino intervalado', 'o que é intervalado', 'como funciona o intervalado'],
  'Intervalado é todo treino que alterna um trecho de esforço com um trecho de recuperação. Os trechos podem ser curtos e rápidos (tiros) ou mais longos e controlados (limiar, VO2máx). Como a pausa permite repetir o esforço, você soma mais tempo em ritmo forte do que conseguiria de uma vez só.' + PL,
  'intervalado intervalo esforco pausa alternar repeticoes', 'Buchheit & Laursen 2013')
a('treino', ['o que é treino de limiar', 'para que serve o treino de limiar', 'treino em Z4'],
  'Treino de limiar é feito no ritmo mais forte que você sustenta de forma estável, em repetições com pausa curta ou em um bloco contínuo. Serve para você segurar ritmos mais rápidos por mais tempo, que é o que decide provas de 5 km à maratona.' + PL,
  'limiar z4 threshold sustentar ritmo forte controlado serve', 'Casado et al. 2023')
a('treino', ['o que é treino longo', 'o que é longão', 'o que é treino de longa distância'],
  'O longão é o treino mais comprido da semana, em ritmo leve. Ele aumenta a resistência, ensina o corpo a usar gordura como energia, fortalece tendões e articulações e prepara a cabeça para ficar muito tempo correndo.' + PL,
  'longo longao longa distancia resistencia comprido')
a('treino', ['o que é rodagem', 'o que é treino leve', 'para que serve a rodagem', 'o que é treino de base'],
  'Rodagem é a corrida contínua em ritmo leve, de conversa (Z2). É a maior parte do treino de quem corre bem: constrói a base aeróbia, com mais vasos e mitocôndrias, e permite somar volume sem desgastar.' + PL,
  'rodagem leve continuo base aerobia z2 trote', 'Seiler 2010')
a('treino', ['o que é treino regenerativo', 'para que serve o regenerativo', 'o que é trote regenerativo', 'treino em Z1'],
  'Regenerativo é uma corrida curta e bem leve (Z1), mais devagar que a rodagem. Serve para movimentar o corpo e ajudar a recuperação depois de um treino forte ou de uma prova, sem somar cansaço.' + PL,
  'regenerativo z1 recuperacao solto bem leve trote')
a('treino', ['o que é treino progressivo', 'para que serve o progressivo'],
  'No progressivo você começa leve e vai aumentando o ritmo aos poucos, terminando mais forte do que começou. Ele ensina a controlar a largada e a acelerar com o corpo já cansado, como no fim de uma prova.' + PL,
  'progressivo crescente aumentar ritmo terminar forte negativo')
a('treino', ['o que é treino de ritmo', 'o que é tempo run', 'o que é ritmo de prova', 'treino em Z3', 'o que é treino moderado'],
  'Treino de ritmo é um trecho contínuo ou em blocos em esforço moderado (Z3), entre o leve e o limiar. Treino em ritmo de prova usa o ritmo que você pretende fazer na sua corrida, para o corpo e a cabeça se acostumarem com ele.' + PL,
  'ritmo tempo run moderado z3 ritmo de prova continuo')
a('treino', ['o que é treino de subida', 'para que serve treino em ladeira', 'tiros de subida'],
  'Treino de subida são repetições em ladeira, subindo forte e descendo devagar para recuperar. É um treino de força para corredor: fortalece glúteos, coxas e panturrilhas e melhora a potência da passada, com menos impacto que o tiro no plano.' + PL,
  'subida ladeira rampa morro forca potencia')
a('treino', ['o que são acelerações', 'o que é strides', 'para que servem as retas', 'o que é reta'],
  'Acelerações, ou retas, são trechos de 15 a 20 segundos em que você acelera de forma solta até um ritmo rápido e desacelera, com pausa completa. Servem para treinar técnica e velocidade sem cansar, e costumam vir no fim de um treino leve ou no aquecimento.' + PL,
  'aceleracoes aceleracao strides retas reta solto rapido curto')
a('treino', ['o que é Z1', 'o que é zona 1'], 'Z1 é a zona mais leve, de recuperação: dá para conversar à vontade. É a zona do aquecimento, do desaquecimento e do regenerativo.', 'z1 zona 1 recuperacao')
a('treino', ['o que é Z3', 'o que é zona 3'], 'Z3 é a zona moderada: a respiração aparece e a fala sai em frases curtas. É um esforço que dá para manter por bastante tempo, mas pede atenção.', 'z3 zona 3 moderado')
a('treino', ['o que é Z4', 'o que é zona 4'], 'Z4 é a zona do limiar: forte e controlado, o ritmo mais rápido que você sustenta de forma estável. Só dá para falar poucas palavras.', 'z4 zona 4 limiar')
a('treino', ['o que é Z5', 'o que é zona 5'], 'Z5 é a zona mais forte, perto do seu VO2máx. Só dá para manter por poucos minutos, por isso aparece em repetições com pausa.', 'z5 zona 5 vo2 maximo')
a('treino', ['como são calculadas as minhas zonas', 'de onde vêm os meus ritmos', 'o que é o teste de zonas'],
  'As suas zonas saem do seu teste ou de um resultado recente de prova. A partir dele o app calcula o ritmo e os batimentos de cada zona, e o seu treinador confere. Quando você evolui, um teste novo atualiza tudo.',
  'calculo zonas teste ritmos calcular vdot previsao')
a('treino', ['o que é volume de treino', 'o que é intensidade', 'o que é carga de treino'],
  'Volume é o quanto você treina: quilômetros ou minutos. Intensidade é o quão forte: a zona ou o ritmo. A carga de treino junta os dois. A planilha equilibra volume e intensidade para você evoluir sem se desgastar.',
  'volume intensidade carga de treino quilometragem')
a('treino', ['o que é periodização', 'o que é ciclo de treino', 'o que é bloco de treino', 'o que é mesociclo'],
  'Periodização é a organização do treino no tempo. As semanas formam blocos, e cada bloco tem um objetivo: construir base, ganhar ritmo, preparar para a prova. Entre eles entram semanas leves, para o corpo absorver o que treinou.',
  'periodizacao ciclo bloco mesociclo microciclo macrociclo fases base especifico')
a('treino', ['o que é frequência cardíaca máxima', 'o que é FC máxima', 'o que é frequência de repouso'],
  'Frequência cardíaca máxima é o maior número de batimentos por minuto que o seu coração alcança no esforço. A de repouso é a mais baixa, medida parado ou dormindo. Com o treino, a de repouso costuma cair. As duas ajudam a definir as suas zonas.',
  'frequencia cardiaca maxima repouso fc fcmax batimentos bpm')
a('treino', ['o que é economia de corrida'],
  'Economia de corrida é quanto de energia você gasta para manter um ritmo. Quem é mais econômico corre no mesmo ritmo cansando menos. Ela melhora com volume leve, treino de força, pliometria e técnica.',
  'economia de corrida eficiencia gasto energia', 'Barnes & Kilding 2015')
a('treino', ['o que é treinão', 'como funciona o treinão da Nexos'],
  'Treinão é o treino em grupo da Nexos, com a equipe e os alunos juntos. As datas aparecem em Eventos e provas, e você confirma a presença por lá.',
  'treinao grupo coletivo equipe encontro')
a('treino', ['o que é treino cruzado', 'posso pedalar ou nadar', 'o que é cross training'],
  'Treino cruzado é uma atividade aeróbia diferente da corrida, como bicicleta, natação ou elíptico. Mantém o condicionamento com menos impacto. Para encaixar na sua semana, combine com o seu treinador.',
  'cruzado cross bicicleta pedalar natacao nadar eliptico')
a('forca', ['o que é treino de força A e B', 'por que tenho treino A e treino B', 'o que é treino de força'],
  'Treino de força usa cargas para deixar músculos, tendões e ossos mais fortes. A planilha divide os exercícios em treinos diferentes, como A e B, para trabalhar o corpo todo ao longo da semana e dar tempo de cada parte se recuperar.',
  'forca treino a b divisao musculacao serie exercicio')
a('forca', ['o que é série e repetição', 'o que é descanso entre séries', 'o que significa 3x10'],
  'Repetição é cada vez que você faz o movimento. Série é um grupo de repetições seguidas. 3 × 10 são três séries de dez repetições, com um descanso entre elas. O descanso deixa você repetir a série com qualidade.',
  'serie repeticao 3x10 descanso intervalo series reps')


# ================= FORÇA: o que a ciência mais recente mostra (a dose de cada aluno é a da planilha) =================
PF = ' O número certo para você é o que está na sua planilha.'
a('forca', ['quantas séries por semana para crescer', 'quantas séries devo fazer', 'volume de treino de força', 'fazer mais séries dá mais resultado'],
  'Mais séries por semana para um músculo trazem mais ganho de massa, mas cada série a mais rende menos que a anterior. Para a força, esse retorno diminui ainda mais rápido: poucas séries bem feitas já dão boa parte do resultado.' + PF,
  'series semana volume quantas dose hipertrofia forca', 'Pelland et al. 2025; Schoenfeld et al. 2017')
a('forca', ['quantas vezes por semana treinar cada músculo', 'frequência do treino de força', 'treinar o mesmo músculo dois dias seguidos'],
  'Para a massa muscular, o que mais conta é o total de séries na semana; dividir em 1, 2 ou 3 dias muda pouco. Para a força, repetir o movimento mais vezes na semana ajuda, porque força também é técnica.' + PF,
  'frequencia vezes semana musculo dividir', 'Pelland et al. 2025; Schoenfeld et al. 2019')
a('forca', ['é melhor muito peso e poucas repetições ou pouco peso e muitas', 'carga alta ou carga baixa', 'quantas repetições para hipertrofia', 'peso leve dá resultado'],
  'Para ganhar massa, cargas leves e pesadas funcionam de forma parecida, desde que a série termine perto do limite. Para ganhar força máxima, cargas mais pesadas são melhores. Por isso a planilha combina as duas ao longo do ciclo.',
  'carga alta baixa pesado leve repeticoes faixa hipertrofia forca maxima', 'Lopez et al. 2021; Schoenfeld et al. 2017')
a('forca', ['quanto tempo descansar entre as séries', 'descanso curto ou longo', 'posso descansar menos para acabar rápido'],
  'Descansos mais longos, de 1 a 3 minutos, deixam você repetir a série com a mesma qualidade, e isso tende a dar mais resultado do que descansar bem pouco. Em exercícios pesados e com vários músculos, vale descansar mais. O tempo de descanso do seu treino já aparece no app.',
  'descanso intervalo entre series minutos tempo', 'Singer et al. 2024; Schoenfeld et al. 2016')
a('forca', ['preciso fazer o movimento completo', 'o que é amplitude de movimento', 'meia repetição funciona'],
  'Fazer o movimento com boa amplitude, principalmente na parte em que o músculo fica mais alongado, tende a dar mais ganho de massa do que repetições curtas. Vá até onde consegue controlar, sem dor.',
  'amplitude movimento completo parcial alongado meia repeticao', 'Wolf et al. 2023')
a('forca', ['devo fazer o movimento devagar', 'velocidade da repetição', 'descer devagar no exercício'],
  'Não existe uma velocidade mágica. Repetições de 2 a 8 segundos no total dão resultado parecido. O que importa é controlar a descida, sem deixar o peso cair, e subir com intenção.',
  'velocidade cadencia tempo repeticao devagar excentrica descida controlar', 'Schoenfeld et al. 2015')
a('forca', ['máquina ou peso livre', 'aparelho é pior que barra', 'halter ou máquina'],
  'Máquinas e pesos livres dão ganhos parecidos de massa muscular. A força melhora mais no tipo de exercício que você treina. O melhor é o que você executa bem e com segurança; a planilha escolhe pensando nisso.',
  'maquina aparelho peso livre barra halter', 'Haugen et al. 2023')
a('forca', ['como aumentar a carga', 'quando subir o peso', 'o que é sobrecarga progressiva', 'subo o peso ou as repetições'],
  'O corpo evolui quando o treino fica um pouco mais difícil com o tempo. Dá para progredir aumentando o peso ou as repetições, e os dois caminhos funcionam. No app, registre o que fez e quantas repetições sobraram: a carga da próxima vez sai daí.',
  'aumentar carga subir peso progressao sobrecarga progressiva', 'Plotkin et al. 2022')
a('forca', ['qual a diferença entre força e hipertrofia', 'ficar forte é o mesmo que ficar grande'],
  'Hipertrofia é o músculo aumentar de tamanho. Força é quanto peso você consegue mover, e depende também do sistema nervoso e da técnica. Dá para ficar mais forte sem crescer muito, principalmente no começo.',
  'diferenca forca hipertrofia tamanho neural')
a('forca', ['correr atrapalha o ganho de massa', 'cardio atrapalha a musculação', 'o que é treino concorrente', 'corrida queima músculo'],
  'Fazer corrida e força juntas não atrapalha o ganho de massa nem de força máxima. O que pode cair um pouco é a potência, quando os dois treinos ficam colados na mesma sessão. Por isso a planilha organiza os dias e a ordem.',
  'concorrente cardio atrapalha interferencia corrida musculacao juntos queima musculo', 'Schumann et al. 2022')
a('forca', ['por que corredor precisa de força', 'musculação melhora a corrida', 'força pesada ou leve para corredor', 'corredor deve pegar peso'],
  'Para quem corre, a força com cargas altas e os saltos melhoram a economia de corrida e o desempenho, sem aumentar o peso corporal de forma relevante. Muitas repetições com peso bem leve não trazem esse efeito. Por isso a força da Nexos tem carga de verdade.',
  'corredor forca economia carga alta pesado pliometria desempenho', 'Llanos-Lagos et al. 2024; Blagrove et al. 2018')
a('forca', ['força diminui o risco de lesão', 'musculação previne lesão'],
  'Músculos, tendões e ossos mais fortes aguentam melhor a carga da corrida. Programas de força bem feitos reduzem lesões no esporte em geral. Na corrida a evidência é menos direta, mas aponta na mesma direção, e a constância na força é o que faz diferença.',
  'lesao prevencao forca risco tendao osso', 'Lauersen et al. 2018')
a('forca', ['quanto de força para manter', 'vou perder músculo se parar uma semana', 'treino mínimo para não perder'],
  'Manter é bem mais fácil do que ganhar. Um treino por semana, com a mesma carga, costuma segurar a força e a massa por semanas. Uma semana parado não apaga o que você construiu.',
  'manter manutencao minimo perder parar semana destreino', 'Spiering et al. 2021; Bickel et al. 2011')
a('forca', ['o que é memória muscular', 'volto rápido depois de parar a musculação'],
  'Quem já treinou recupera força e massa mais rápido do que levou para ganhar da primeira vez. Parte dessa adaptação fica guardada no músculo e no sistema nervoso. Recomece com menos carga e suba aos poucos.',
  'memoria muscular voltar recuperar parado', 'Snijders et al. 2020')
a('forca', ['se não ficar dolorido o treino não funcionou', 'dor muscular é sinal de resultado', 'não senti dor depois do treino'],
  'Dor no dia seguinte não mede a qualidade do treino. Ela aparece mais com exercício novo ou com mais volume do que o costume, e diminui conforme o corpo se adapta. O que mostra resultado é a carga e as repetições subindo com o tempo.',
  'dolorido dor muscular sinal resultado funcionou', 'Damas et al. 2018')
a('forca', ['por que tem semana leve na força', 'o que é deload', 'preciso de semana de descanso na musculação'],
  'A semana mais leve reduz o cansaço acumulado e deixa o corpo pronto para o bloco seguinte. Os estudos mostram que ela não atrapalha o ganho de massa, e pode ser bem leve sem precisar parar de treinar.',
  'deload semana leve descanso reduzir', 'Coleman et al. 2024')
a('forca', ['mulher fica musculosa demais', 'mulher responde igual ao treino de força', 'treino de força para mulher'],
  'Mulheres ganham força e massa muscular na mesma proporção que homens, em relação ao ponto de partida. Ficar muito musculosa exige anos de treino voltado para isso. A força também protege os ossos, o que importa bastante para a mulher.',
  'mulher feminino musculosa responde igual', 'Roberts et al. 2020')
a('forca', ['idoso pode fazer musculação', 'força depois dos 60', 'musculação na terceira idade'],
  'Pode e deve, com orientação. O treino de força aumenta a força e a massa muscular em qualquer idade, melhora o equilíbrio e reduz o risco de queda. A carga começa leve e sobe aos poucos.',
  'idoso idade 60 terceira idade velho envelhecer sarcopenia', 'Fragala et al. 2019')
a('forca', ['força ajuda os ossos', 'musculação e osteoporose', 'corrida fortalece o osso'],
  'O osso responde a carga e impacto. Treino de força com carga e saltos estimula a densidade óssea mais do que atividades sem impacto. Quem tem osteoporose ou osteopenia precisa de liberação e orientação médica antes.',
  'osso ossos densidade ossea osteoporose osteopenia', 'Watson et al. 2018')
a('forca', ['posso perder gordura só da barriga', 'abdominal queima barriga', 'emagrecer uma parte do corpo'],
  'Não dá para escolher de onde a gordura sai. Fazer abdominal fortalece o abdômen, mas a gordura diminui no corpo todo, com o tempo, por alimentação, treino e sono. Para o seu plano alimentar, procure um nutricionista.',
  'gordura localizada barriga abdominal queimar emagrecer parte', 'Ramirez-Campillo et al. 2013')
a('forca', ['ordem dos exercícios importa', 'qual exercício fazer primeiro'],
  'O exercício feito primeiro é o que mais evolui em força, porque você está descansado. Por isso os movimentos principais costumam vir no começo do treino. Siga a ordem que está no app.',
  'ordem exercicios primeiro sequencia', 'Nunes et al. 2021')
a('forca', ['preciso aquecer antes da musculação', 'como aquecer para o treino de força'],
  'Alguns minutos de movimento leve e uma ou duas séries com pouca carga do primeiro exercício já preparam o corpo. Não precisa de aquecimento longo.',
  'aquecer aquecimento musculacao forca series leves')
a('forca', ['exercício em uma perna só é melhor', 'por que faço exercício unilateral'],
  'Exercícios em uma perna, como o afundo e o agachamento búlgaro, treinam força, equilíbrio e controle do quadril, e ajudam a diminuir diferenças entre os lados. Como a corrida acontece em uma perna de cada vez, eles fazem sentido para o corredor.',
  'unilateral uma perna afundo bulgaro equilibrio')
a('forca', ['para que serve fortalecer o core', 'o que é core', 'abdominal ajuda na corrida'],
  'Core é o conjunto de músculos do tronco e do quadril. Ele estabiliza o corpo para as pernas e os braços fazerem força. Um core forte ajuda a manter a postura quando o cansaço chega.',
  'core abdomen tronco prancha estabilidade')
a('forca', ['por que fortalecer a panturrilha', 'panturrilha é importante para correr'],
  'A panturrilha e o tendão de Aquiles são os que mais trabalham na corrida: absorvem e devolvem energia a cada passo. Panturrilhas fortes sustentam o ritmo e protegem o tendão.',
  'panturrilha aquiles tendao soleo gemeos')
a('forca', ['o que é treino isométrico', 'para que serve ficar parado segurando'],
  'No isométrico o músculo faz força sem movimento, como na prancha ou segurando uma posição. Ele ganha força naquele ângulo e costuma ser bem tolerado por tendões sensíveis.',
  'isometrico isometria parado segurar prancha', 'Rio et al. 2015')
a('forca', ['posso treinar força no mesmo dia da corrida', 'força antes ou depois da corrida'],
  'Pode. Quando os dois caem no mesmo dia, o ideal é dar algumas horas entre eles e fazer primeiro o treino mais importante do dia. A sua planilha já define os dias e a ordem.',
  'mesmo dia forca corrida antes depois ordem', 'Schumann et al. 2022')
a('forca', ['quanto tempo para ver resultado na musculação', 'em quanto tempo o músculo cresce'],
  'A força sobe já nas primeiras semanas, porque o sistema nervoso aprende o movimento. O aumento do músculo aparece depois, em geral a partir de 6 a 10 semanas de treino constante.',
  'tempo resultado musculacao crescer semanas', 'Damas et al. 2018')

# ================= CORRIDA: o que a ciência mais recente mostra =================
a('treino', ['quanto posso aumentar a corrida por vez', 'regra dos 10 por cento', 'posso fazer um longão bem maior que o anterior'],
  'O maior risco de lesão por sobrecarga aparece quando um único treino passa muito do mais longo que você fez nos últimos 30 dias. Um estudo com mais de 5 mil corredores encontrou risco maior já acima de 10%. Por isso a planilha da Nexos aumenta o longão aos poucos.',
  'aumentar 10 por cento regra longao salto distancia lesao sobrecarga', 'Frandsen et al. 2025')
a('treino', ['o que é treino polarizado', 'o que é 80/20', 'polarizado ou piramidal'],
  'São formas de distribuir a intensidade. Nas duas, a maior parte do treino é leve. No polarizado, o restante é quase todo forte; no piramidal, há mais treino moderado e de limiar e pouco treino muito forte. Os estudos mostram resultados próximos, e o que as duas têm em comum é a base leve.',
  'polarizado piramidal 80 20 distribuicao intensidade', 'Rosenblat et al. 2025; Seiler 2010')
a('treino', ['o que é o método norueguês', 'o que é duplo limiar', 'treino de limiar controlado por lactato'],
  'É uma forma de treinar com muito volume leve e sessões de limiar bem controladas, em repetições com pausa curta, sem passar do ponto. O controle da intensidade permite somar mais tempo em ritmo forte com menos desgaste.',
  'noruegues norueguesa duplo limiar lactato ingebrigtsen', 'Casado et al. 2023')
a('treino', ['correr mais km melhora a maratona', 'volume ou intensidade o que importa mais', 'os melhores treinam mais devagar'],
  'Em dados de treino de mais de 100 mil maratonistas, os mais rápidos corriam mais quilômetros por semana, e quase toda essa diferença vinha de volume leve. O treino forte era parecido entre os grupos.',
  'volume km maratona rapidos leve intensidade importa', 'Muniz-Pumares et al. 2024')
a('treino', ['o que é durabilidade', 'por que quebro no final da prova', 'resistência à fadiga'],
  'Durabilidade é a capacidade de manter o rendimento depois de muito tempo correndo. Dois corredores com o mesmo teste descansados podem render diferente no fim de uma prova longa. Ela melhora com volume, longões e força.',
  'durabilidade fadiga final quebrar resistencia', 'Jones 2024; Maunder et al. 2021')
a('treino', ['o que é deriva cardíaca', 'por que o batimento sobe no mesmo ritmo', 'frequência subindo no longão'],
  'Em treinos longos, o batimento sobe aos poucos mesmo no mesmo ritmo. Isso vem do calor, da perda de líquido e do cansaço. Quando essa subida diminui com as semanas, é sinal de que a sua base aeróbia melhorou.',
  'deriva cardiaca batimento sobe mesmo ritmo desacoplamento', 'Coyle & González-Alonso 2001')
a('treino', ['como o corpo se adapta ao calor', 'o que é aclimatação', 'quanto tempo para acostumar com o calor'],
  'O corpo se acostuma ao calor em 1 a 2 semanas de treinos nele: você passa a suar mais cedo e mais, o batimento baixa e o esforço fica mais fácil. Nesse período, corra mais devagar e hidrate-se bem.',
  'aclimatacao calor acostumar adaptar suor', 'Périard et al. 2015')
a('treino', ['como é o polimento para a maratona', 'quanto reduzir antes da prova', 'o que é taper'],
  'O polimento reduz o volume nas últimas 2 a 3 semanas, mantendo treinos em ritmo de prova. Em dados de maratonistas amadores, quem fez um polimento organizado de até 3 semanas terminou a prova mais rápido.',
  'polimento taper reduzir antes prova maratona semanas', 'Smyth & Lawlor 2021; Bosquet et al. 2007')
a('treino', ['qual a cadência ideal', 'qual a cadência certa', '180 passos por minuto é o certo', 'devo aumentar minha cadência'],
  'Não existe um número certo para todo mundo, e os 180 passos por minuto não são regra. Aumentar a sua cadência em 5 a 10% reduz a carga no joelho e no quadril, o que pode ajudar quem tem dor nessas regiões. O Metrônomo do app ajuda a treinar isso.',
  'cadencia 180 passos ideal aumentar', 'Heiderscheit et al. 2011')
a('treino', ['devo pisar com a ponta do pé', 'pisar com o calcanhar é errado', 'qual a pisada certa para correr'],
  'Não há um jeito de pisar que seja melhor para todo mundo. Pisar com o calcanhar ou com o meio do pé muda onde a carga cai, sem reduzir o total de lesões. Mudar a pisada de repente costuma trazer mais problema do que solução.',
  'pisar ponta calcanhar antepe mediope pisada aterrissagem', 'Anderson et al. 2020')
a('treino', ['alongar previne lesão', 'alongamento evita lesão na corrida'],
  'Os estudos não mostram que alongar antes ou depois de correr reduza lesões por sobrecarga. Alongar pode fazer bem para a sensação do corpo e para a mobilidade. O que protege é carga bem dosada, força e descanso.',
  'alongar alongamento previne lesao evita', 'Lauersen et al. 2014')
a('treino', ['banho de gelo ajuda', 'imersão em água gelada depois do treino', 'gelo atrapalha o ganho'],
  'A água gelada alivia a sensação de dor e cansaço depois de treinos e provas duras. Usada sempre depois do treino de força, pode reduzir um pouco o ganho de massa muscular. Vale mais em semanas de prova ou de muito volume.',
  'gelo banho imersao agua gelada crioterapia recuperacao', 'Piñero et al. 2024; Roberts et al. 2015')
a('treino', ['massagem e rolo ajudam na recuperação', 'liberação miofascial funciona', 'pistola de massagem'],
  'Massagem e rolo reduzem a sensação de dor muscular por algumas horas e melhoram a mobilidade na hora. Não aceleram a recuperação do músculo em si. Se você se sente melhor, pode usar.',
  'massagem rolo liberacao miofascial pistola foam roller', 'Wiewelhove et al. 2019')
a('treino', ['dormir mais melhora o rendimento', 'sono e desempenho'],
  'Dormir bem é a forma de recuperação com mais evidência. Estudos com atletas que passaram a dormir mais mostraram melhora de velocidade, precisão e disposição. Dormir pouco aumenta a sensação de esforço no mesmo ritmo.',
  'sono dormir mais rendimento desempenho recuperacao', 'Walsh et al. 2021')
a('treino', ['devo tomar carboidrato durante o longão', 'gel na corrida', 'quando usar gel'],
  'Em treinos e provas de mais de 60 a 90 minutos, repor carboidrato durante o esforço ajuda a manter o ritmo. A quantidade e o tipo dependem de você e precisam ser testados no treino. Quem define isso é o nutricionista.',
  'gel carboidrato durante longao prova repor', 'Burke et al. 2011')
a('treino', ['treinar em jejum é melhor', 'correr em jejum queima mais gordura'],
  'Correr em jejum faz o corpo usar mais gordura naquele treino, mas isso não significa perder mais gordura ao longo das semanas. Em treino forte ou longo, o rendimento cai. Para decidir no seu caso, fale com o nutricionista e com o seu treinador.',
  'jejum queimar gordura treino sem comer', 'Vieira et al. 2016')
a('treino', ['correr faz mal para o joelho', 'corrida desgasta a articulação', 'correr dá artrose'],
  'Corredores recreativos têm menos artrose de joelho e quadril do que pessoas sedentárias. A cartilagem se adapta à carga bem dosada. O risco aparece com aumento brusco de treino, e é isso que a planilha evita.',
  'joelho artrose desgaste articulacao cartilagem faz mal', 'Alentorn-Geli et al. 2017')
a('treino', ['quanto tempo dura a adaptação de um treino', 'em quanto tempo perco o condicionamento', 'o que é destreino'],
  'Com 2 a 4 semanas sem treinar, o fôlego começa a cair, mais rápido no começo. A boa notícia é que pouco treino já segura bastante: manter a intensidade com menos volume preserva a forma por semanas.',
  'destreino perder condicionamento parar semanas manter', 'Mujika & Padilla 2000; Spiering et al. 2021')
a('treino', ['treino curto e forte vale a pena', 'o que é HIIT', 'HIIT ou treino contínuo'],
  'O treino intervalado de alta intensidade melhora o VO2máx em pouco tempo, e o contínuo leve constrói a base com pouco desgaste. Os dois se somam; trocar um pelo outro não funciona tão bem. A planilha usa cada um na dose certa.',
  'hiit alta intensidade curto continuo intervalado', 'Milanović et al. 2015')
a('treino', ['corredor mais velho deve treinar diferente', 'correr depois dos 50', 'treino para master'],
  'Com a idade, a recuperação pede mais tempo e a força e a potência caem mais rápido que o fôlego. Por isso, para o corredor master, a força e os dias leves ganham ainda mais importância. O princípio do treino é o mesmo.',
  'master idade 50 60 mais velho envelhecer veterano', 'Willy & Paquette 2019')
a('treino', ['posso caminhar no meio da corrida', 'correr e caminhar funciona', 'intercalar caminhada'],
  'Pode. Alternar corrida e caminhada é um jeito válido de construir resistência, principalmente no começo ou na volta de uma pausa. Em maratonas, quem usou essa estratégia terminou com tempos parecidos e menos desgaste muscular.',
  'caminhar caminhada intercalar correr andar', 'Hottenrott et al. 2016')
a('treino', ['esteira ou rua qual é melhor', 'treinar só na esteira'],
  'O esforço e a mecânica são parecidos na esteira e na rua em ritmos leves e moderados. A rua prepara melhor para vento, piso e curvas da prova. Dá para usar as duas; avise no registro quando for esteira.',
  'esteira rua melhor diferenca so esteira', 'Van Hooren et al. 2020')

# ---------------- PERGUNTAS SOBRE A VIDA E SOBRE SI (tom: acolhe, não promete o que não sabe, liga ao treino) ----------------
a('mente', ['qual o sentido da vida', 'a vida tem sentido', 'para que a gente vive', 'por que eu existo', 'qual o sentido de tudo isso'],
  'Essa pergunta acompanha a humanidade desde sempre, e cada pessoa encontra a própria resposta. Muita gente encontra sentido em cuidar de quem ama, em fazer bem o seu trabalho e em se tornar um pouco melhor a cada dia. O treino ajuda nisso, porque mostra na prática que o esforço de hoje aparece amanhã.',
  'sentido vida existir existencia viver proposito por que existo')
a('mente', ['qual é o meu propósito', 'não sei o que quero da vida', 'estou perdido na vida', 'não sei o que fazer da vida'],
  'Propósito costuma aparecer aos poucos, no que você faz com cuidado e no que faz falta quando você não faz. Enquanto a resposta grande não chega, vale cuidar do que está ao alcance: dormir bem, treinar, conversar com quem você gosta. Passos pequenos clareiam o caminho.',
  'proposito perdido rumo caminho futuro vida quero')
a('mente', ['por que eu corro', 'por que as pessoas correm', 'qual o sentido de correr', 'para que correr'],
  'Cada um tem o seu motivo: saúde, cabeça mais leve, uma prova, um tempo só seu. Correr também ensina coisas que servem fora da pista, como paciência e constância. O seu motivo pode mudar com os anos, e tudo bem.',
  'por que correr sentido motivo razao corrida')
a('mente', ['vale a pena treinar', 'vale a pena todo esse esforço', 'por que treinar', 'para que treinar tanto'],
  'Vale. Quem treina com regularidade ganha fôlego, força, sono melhor e mais disposição para o dia, e isso aparece na escada do prédio e no fim da tarde. O esforço de cada treino volta para a sua vida.',
  'vale pena esforco treinar compensa adianta')
a('mente', ['será que eu vou conseguir', 'vou conseguir', 'e se eu não conseguir', 'e se eu falhar', 'tenho medo de fracassar'],
  'Você vai chegando um treino de cada vez. Ninguém precisa resolver a meta inteira hoje, só o treino de hoje. Se um dia sair ruim, ele ensina alguma coisa e o próximo vem. O seu treinador ajusta o caminho com você.',
  'conseguir falhar fracassar medo sera capaz dar conta')
a('mente', ['estou velho demais para começar', 'comecei tarde demais', 'sou velho para correr', 'ainda dá tempo de começar'],
  'Dá tempo. O corpo responde ao treino em qualquer idade: força, fôlego e equilíbrio melhoram em quem começa aos 40, aos 60 e depois. A sua planilha respeita o seu ponto de partida, e o que conta é a regularidade.',
  'velho idade tarde comecar tempo velha idoso')
a('mente', ['sou um fracasso', 'eu só erro', 'nada dá certo para mim', 'sou um inútil', 'eu não presto'],
  'Um dia ruim ou uma fase difícil não definem quem você é. Você está aqui, cuidando de si, e isso já diz muito. Escolha uma coisa pequena para fazer bem hoje. Se esse peso estiver grande, converse com alguém de confiança ou com o seu treinador.',
  'fracasso inutil erro nada certo presto lixo')
a('mente', ['eu sou suficiente', 'eu sou bom o bastante', 'será que sou capaz', 'eu mereço'],
  'Você é suficiente do jeito que está hoje, e pode continuar crescendo a partir daí. O treino serve para você ficar melhor para a sua vida, no seu tempo.',
  'suficiente bastante capaz mereco merecer valor')
a('mente', ['o que é felicidade', 'como ser feliz', 'como ser mais feliz'],
  'Felicidade costuma estar mais na rotina do que nos grandes momentos: sono em dia, corpo em movimento, gente querida por perto e alguma coisa que dê orgulho de fazer. O exercício regular melhora o humor, então você já está cuidando de uma parte importante.',
  'felicidade feliz alegria bem estar')
a('mente', ['o que é sucesso', 'como ter sucesso na vida', 'como vencer na vida'],
  'Sucesso é chegar perto do que importa para você, e isso muda de pessoa para pessoa. No treino ele aparece como constância: semanas cumpridas pesam mais do que um dia brilhante. Na vida costuma funcionar igual.',
  'sucesso vencer vitoria vida conquistar')
a('mente', ['por que é tão difícil', 'por que a vida é difícil', 'por que tudo é tão difícil', 'a vida é injusta'],
  'As coisas que valem costumam pedir esforço, e sentir o peso disso é humano. Dividir em partes pequenas ajuda: o treino de hoje, a tarefa de agora. Descansar também faz parte do caminho. Se estiver pesado, divida com alguém de confiança.',
  'dificil dificuldade injusta injustica pesado duro')
a('mente', ['estou me sentindo sozinho', 'me sinto sozinha', 'solidão', 'não tenho amigos'],
  'Sentir-se só dói, e muita gente passa por isso. No treino você tem companhia: os seus treinadores acompanham você, e a turma da Nexos está no Mural e nos eventos. Mandar uma mensagem para alguém hoje já é um bom começo.',
  'sozinho sozinha solidao amigos isolado')
a('mente', ['tenho medo da morte', 'tenho medo de envelhecer', 'penso muito na morte'],
  'Esse medo é dos mais humanos que existem. Pensar na finitude pode lembrar a gente de cuidar do que importa agora: a saúde, as pessoas, o que dá gosto de fazer. Se ele estiver tirando o seu sono, vale conversar com um psicólogo.',
  'medo morte envelhecer finitude morrer velhice')
a('mente', ['deus existe', 'você acredita em deus', 'qual a religião certa'],
  'Essa é uma questão de fé, e cada pessoa tem a sua resposta. Eu respeito todas. Se a sua fé dá força a você, ela também ajuda no treino.',
  'deus religiao fe acredita igreja espiritual')
a('mente', ['o que acontece depois da morte', 'existe vida após a morte'],
  'Ninguém sabe com certeza, e as tradições religiosas e filosóficas respondem de jeitos diferentes. O que está ao nosso alcance é viver bem o tempo que temos, com saúde e perto de quem a gente gosta.',
  'depois morte vida apos alem')
a('cotidiano', ['você tem sentimentos', 'você sente alguma coisa', 'você fica triste', 'você é feliz'],
  'Eu sou o chat do app, um programa, e não sinto como você sente. Fui feito para acompanhar os seus treinos e apoiar você, e é isso que eu faço em cada resposta.',
  'sentimentos sente sentir emocao feliz triste voce')
a('cotidiano', ['você gosta de mim', 'você me ama', 'você é meu amigo', 'posso ser seu amigo'],
  'Estou aqui para ajudar você sempre que precisar. Sou um programa, então amizade de verdade fica com as pessoas da sua vida, e eu sigo do seu lado no treino.',
  'gosta ama amigo amizade voce')
a('cotidiano', ['você pensa', 'você é inteligente', 'você é de verdade', 'você existe', 'você tem consciência'],
  'Eu existo como parte do app: leio os seus dados e procuro a melhor resposta numa base montada pela equipe da Nexos. Pensar como uma pessoa eu não penso. O que eu sei fazer bem é explicar o seu treino.',
  'pensa inteligente verdade existe consciencia robo voce')
a('mente', ['estou com medo', 'tenho medo', 'estou assustado'],
  'Medo aparece quando alguma coisa importa para a gente. Diga do que é o medo, se quiser, que eu tento ajudar. Se for do treino ou da prova, o seu treinador também orienta.',
  'medo assustado receio')
a('mente', ['motivação ou disciplina', 'o que é disciplina', 'como não depender de motivação'],
  'Motivação vem e vai. Disciplina é fazer o combinado mesmo no dia sem vontade, e ela fica mais fácil com horário fixo, roupa separada na véspera e meta pequena. Cada treino cumprido reforça o hábito.',
  'disciplina motivacao vontade habito depender')
a('treino', ['correr todo dia é bom', 'posso correr todos os dias', 'preciso correr todo dia', 'treinar todo dia faz mal'],
  'Quem define os seus dias de corrida é a planilha. Ela alterna os treinos e o descanso na dose certa para você, e o descanso é parte do treino. Se quiser correr mais dias, combine com o seu treinador.',
  'todo dia todos dias diariamente correr treinar sempre descanso')
a('mente', ['estou com preguiça de treinar', 'tenho preguiça', 'que preguiça', 'bateu a preguiça'],
  'Acontece com todo mundo, inclusive com atleta experiente. Combine com você só os primeiros 10 minutos: na maioria das vezes o corpo aquece e o treino sai. Depois, o registro no app fica como prova de que você foi.',
  'preguica preguicoso vontade moleza')
a('mente', ['eu odeio correr', 'não gosto de correr', 'correr é chato', 'não gosto de treinar'],
  'Tem dia que correr não é gostoso mesmo, e isso passa. O que costuma mudar a relação com a corrida é o ritmo leve, em que dá para conversar, e a sensação de dever cumprido depois. Conte ao seu treinador o que mais incomoda, que ele ajusta.',
  'odeio gosto chato detesto correr treinar')
a('mente', ['quero desistir do treino', 'vou desistir', 'penso em parar de treinar', 'vou parar de correr'],
  'Antes de parar, fale com o seu treinador: muitas vezes um ajuste na planilha resolve o que está pesando. Você já construiu uma base com os treinos que fez, e ela continua sua. Um passo menor hoje ainda é um passo.',
  'desistir parar largar abandonar treino correr')
a('mente', ['o que é ser atleta', 'o que faz um bom atleta', 'como ser um bom atleta', 'como ser um bom corredor'],
  'Atleta é quem treina com constância, respeita o descanso e aprende com cada treino. Tempo e pódio são consequência. Quem cumpre a planilha semana após semana já é atleta.',
  'atleta bom corredor ser definicao')
a('mente', ['tenho orgulho de mim', 'estou orgulhoso', 'estou feliz', 'hoje estou muito feliz', 'estou me sentindo bem'],
  'Que bom ler isso. Guarde esse momento, porque ele é resultado do que você vem fazendo. Se quiser, registre no Diário do caderno para lembrar depois.',
  'orgulho orgulhoso feliz alegre bem contente')
a('mente', ['estou com raiva', 'estou irritado', 'estou com ódio', 'estou estressado com tudo'],
  'Raiva é energia, e dá para usar a favor. Respire fundo por um minuto, beba uma água e, se for dia de treino, vá no ritmo da planilha, que o movimento ajuda a acalmar. Depois, com calma, olhe de novo para o que irritou.',
  'raiva irritado odio bravo nervoso')
a('mente', ['você acha que eu vou bater minha meta', 'vou bater meu recorde', 'vou conseguir correr a prova', 'vou conseguir terminar a prova'],
  'Você está no caminho para isso. Meta se constrói treino a treino, e a sua planilha foi montada mirando nela. Cumpra os treinos no ritmo que o seu treinador passou e acompanhe os números em Evolução.',
  'meta recorde prova conseguir bater terminar completar')
