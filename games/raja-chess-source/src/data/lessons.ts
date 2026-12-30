import type { ChessLesson } from '../chess/types';

export const CHESS_LESSONS: ChessLesson[] = [
  // ================= BEGINNER LESSONS (8) =================
  {
    id: 'beg-1-board',
    category: 'beginner',
    titleSi: '1. චෙස් පුවරුව හඳුනාගැනීම',
    titleEn: '1. Chessboard Introduction',
    summarySi: 'පුවරුවේ කොටු 64, අකුරු (a-h), අංක (1-8) සහ මධ්‍යම කොටු පාලනය ඉගෙන ගන්න.',
    summaryEn: 'Learn the 64 squares, files (a–h), ranks (1–8), and controlling the center.',
    explanationSi:
      'චෙස් පුවරුව කොටු 8×8 = 64 කින් සමන්විතයි. සිරස් පේළි a සිට h දක්වාත්, තිරස් පේළි 1 සිට 8 දක්වාත් නම් කර ඇත. d4, e4, d5, e5 යන මධ්‍යම කොටු 4 පාලනය කිරීම ක්‍රීඩාවේදී ඉතා වැදගත් වේ. e2 සිට e4 දක්වා සෙබළා ඉදිරියට ගෙන යන්න.',
    explanationEn:
      'A chessboard has 64 squares arranged in files (a–h) and ranks (1–8). Controlling the central four squares (d4, e4, d5, e5) gives your pieces maximum mobility. Move the king-pawn from e2 to e4.',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'e2e4',
        san: 'e4',
        promptSi: 'මධ්‍යම කොටුව පාලනය කිරීමට e2 සෙබළා e4 වෙත ගෙන යන්න (e4).',
        promptEn: 'Push the e2 pawn to e4 to claim the center.',
      },
    ],
  },
  {
    id: 'beg-2-pieces',
    category: 'beginner',
    titleSi: '2. ඉත්තන්ගේ චලනය (අශ්වයා සහ බිෂොප්)',
    titleEn: '2. Piece Movements (Knight & Bishop)',
    summarySi: 'අශ්වයාගේ L-හැඩැති පැනීම සහ බිෂොප්ගේ විකර්ණ චලනය පුහුණු වන්න.',
    summaryEn: 'Practice the Knight L-jump and the Bishop diagonal movement.',
    explanationSi:
      'අශ්වයාට (Knight) පමණක් වෙනත් ඉත්තන් උඩින් පැනිය හැකිය. එය L හැඩයට (කොටු 2 + 1) ගමන් කරයි. බිෂොප් (Bishop) තමන් සිටින වර්ණයේ කොටු දිගේ විකර්ණව (diagonally) ගමන් කරයි.',
    explanationEn:
      'The Knight moves in an L-shape and is the only piece that can jump over others. The Bishop glides diagonally across squares of its starting color.',
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    playerColor: 'w',
    steps: [
      {
        uci: 'g1f3',
        san: 'Nf3',
        promptSi: 'g1 අශ්වයා f3 වෙත ගෙන ගොස් e5 සෙබළාට පහර දෙන්න (Nf3).',
        promptEn: 'Develop the g1 Knight to f3, attacking the e5 pawn.',
      },
      {
        uci: 'b8c6',
        san: 'Nc6',
        promptSi: 'ප්‍රතිවාදියා Nc6 ක්‍රීඩා කරයි.',
        promptEn: 'Black defends with Nc6.',
        autoPlay: true,
      },
      {
        uci: 'f1c4',
        san: 'Bc4',
        promptSi: 'දැන් f1 බිෂොප් විකර්ණව c4 වෙත ගෙන යන්න (Bc4).',
        promptEn: 'Now develop your Bishop diagonally from f1 to c4.',
      },
    ],
  },
  {
    id: 'beg-3-capture',
    category: 'beginner',
    titleSi: '3. ඉත්තන් අල්ලා ගැනීම (Capturing)',
    titleEn: '3. How to Capture Pieces',
    summarySi: 'ආරක්ෂාවක් නොමැති ප්‍රතිවාදී ඉත්තන් නිවැරදිව අල්ලා ගැනීම.',
    summaryEn: 'Capture an undefended enemy piece cleanly.',
    explanationSi:
      'ඔබේ ඉත්තෙකුට ළඟා විය හැකි කොටුවක සිටින ප්‍රතිවාදී ඉත්තෙකු එම කොටුවට ගමන් කර අල්ලා ගත හැකිය. මෙහිදී කළු පිලේ e5 සෙබළා ආරක්ෂාවක් නොමැතිව සිටී.',
    explanationEn:
      'You capture an opponent piece by moving onto its square. Here Black left the e5 pawn undefended—capture it with your Knight.',
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    playerColor: 'w',
    steps: [
      {
        uci: 'f3e5',
        san: 'Nxe5',
        promptSi: 'f3 අශ්වයා මගින් e5 හි සිටින කළු සෙබළා අල්ලා ගන්න (Nxe5).',
        promptEn: 'Capture the undefended e5 pawn with your Knight (Nxe5).',
      },
    ],
  },
  {
    id: 'beg-4-checkmate',
    category: 'beginner',
    titleSi: '4. චෙක් සහ චෙක්මේට්',
    titleEn: '4. Check and Checkmate',
    summarySi: 'රජුට ගැලවීමක් නොමැති වන සේ චෙක්මේට් ලබා දීම ඉගෙන ගන්න.',
    summaryEn: 'Deliver checkmate where the enemy King has no legal escape.',
    explanationSi:
      'රජුට පහරක් එල්ල වූ විට එය "චෙක්" (Check) වේ. රජුට පලා යාමට, පහර අවහිර කිරීමට හෝ පහර දෙන ඉත්තා අල්ලා ගැනීමට නොහැකි නම් එය "චෙක්මේට්" (Checkmate) වී ක්‍රීඩාව ජයග්‍රහණය වේ.',
    explanationEn:
      'When the King is attacked, it is in Check. When the King cannot move to safety, block, or capture the attacker, it is Checkmate and the game ends immediately.',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    playerColor: 'w',
    steps: [
      {
        uci: 'h5f7',
        san: 'Qxf7#',
        promptSi: 'c4 බිෂොප්ගේ සහාය ඇතිව රැජින f7 වෙත ගෙන ගොස් චෙක්මේට් කරන්න (Qxf7#).',
        promptEn: 'Move your Queen to f7 (protected by your Bishop) for Checkmate (Qxf7#).',
      },
    ],
  },
  {
    id: 'beg-5-castling',
    category: 'beginner',
    titleSi: '5. කාස්ලිං (Castling)',
    titleEn: '5. Castling',
    summarySi: 'රජු ආරක්ෂා කර රූක් ක්‍රීඩාවට එක් කරන විශේෂ චලනය.',
    summaryEn: 'Protect your King and activate your Rook in a single move.',
    explanationSi:
      'රජු සහ රූක් මීට පෙර චලනය වී නොමැති නම්, ඒ අතර කොටු හිස් නම්, සහ රජු චෙක් තත්ත්වයේ නොමැති නම් රජු කොටු දෙකක් රූක් දෙසට ගෙන ගොස් කාස්ලිං (O-O) සිදු කළ හැකිය.',
    explanationEn:
      'When neither the King nor Rook has moved, squares between them are empty, and the King does not pass through check, slide the King two squares toward the Rook to castle (O-O).',
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    playerColor: 'w',
    steps: [
      {
        uci: 'e1g1',
        san: 'O-O',
        promptSi: 'සුදු රජු e1 සිට g1 වෙත ගෙන ගොස් රජු පැත්තේ කාස්ලිං සිදු කරන්න (O-O).',
        promptEn: 'Move the White King from e1 to g1 to castle kingside (O-O).',
      },
    ],
  },
  {
    id: 'beg-6-en-passant',
    category: 'beginner',
    titleSi: '6. එන් පැසාන්ට් (En Passant)',
    titleEn: '6. En Passant',
    summarySi: 'සෙබළුන්ට පමණක් විශේෂ වූ එන් පැසාන්ට් අල්ලා ගැනීමේ රීතිය.',
    summaryEn: 'Master the special En Passant pawn capture rule.',
    explanationSi:
      'කළු සෙබළා d7 සිට එකවර කොටු දෙකක් ඉදිරියට d5 වෙත පැමිණ ඔබේ e5 සෙබළාට යාබදව නතර වූ විට, ඊළඟ චලනයේදීම e5 සෙබළාට d6 වෙත ගමන් කර d5 සෙබළා අල්ලා ගත හැකිය.',
    explanationEn:
      'Because Black just pushed the d-pawn two squares from d7 to d5 past your e5 pawn, you may capture it on this exact turn by moving your pawn diagonally to d6.',
    fen: 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3',
    playerColor: 'w',
    steps: [
      {
        uci: 'e5d6',
        san: 'exd6',
        promptSi: 'e5 සෙබළා d6 කොටුවට ගෙන ගොස් එන් පැසාන්ට් මගින් d5 සෙබළා අල්ලා ගන්න (exd6).',
        promptEn: 'Move the e5 pawn to d6 to capture Black’s d5 pawn en passant (exd6).',
      },
    ],
  },
  {
    id: 'beg-7-promotion',
    category: 'beginner',
    titleSi: '7. සෙබළා උසස් කිරීම (Pawn Promotion)',
    titleEn: '7. Pawn Promotion',
    summarySi: 'අවසන් පේළියට ළඟා වන සෙබළෙකු රැජිනක් බවට පත් කරන්න.',
    summaryEn: 'Reach the 8th rank and promote your pawn into a Queen.',
    explanationSi:
      'ඔබේ සෙබළෙකු පුවරුවේ අනෙක් කෙළවරට (8 වන පේළියට) ළඟා වූ විට එය රැජිනක් (Queen), රූක්, බිෂොප් හෝ අශ්වයෙකු බවට උසස් කළ හැකිය. බොහෝ විට රැජින තෝරා ගැනීම වඩාත් ශක්තිමත් වේ.',
    explanationEn:
      'When a pawn reaches the farthest rank, it transforms into a Queen, Rook, Bishop, or Knight. Push e7 to e8 and promote to a Queen!',
    fen: '8/4P2k/8/8/8/8/8/4K3 w - - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'e7e8q',
        san: 'e8=Q',
        promptSi: 'e7 සෙබළා e8 වෙත ගෙන ගොස් රැජිනක් බවට උසස් කරන්න (e8=Q).',
        promptEn: 'Advance the e7 pawn to e8 and promote to a Queen (e8=Q).',
      },
    ],
  },
  {
    id: 'beg-8-opening',
    category: 'beginner',
    titleSi: '8. මූලික ආරම්භක මූලධර්ම',
    titleEn: '8. Basic Opening Principles',
    summarySi: 'මධ්‍යය අල්ලා ගැනීම, සුළු ඉත්තන් ඉදිරියට ගැනීම සහ රජු ආරක්ෂා කිරීම.',
    summaryEn: 'Control the center, develop Knights and Bishops, and castle early.',
    explanationSi:
      'හොඳ ආරම්භයක රන් නීති 3: (1) e4 හෝ d4 මගින් මධ්‍යය පාලනය කරන්න. (2) අශ්වයන් සහ බිෂොප්වරුන් ඉක්මනින් ක්‍රියාකාරී කොටු වෙත ගෙන එන්න. (3) රජු කාස්ලිං කර ආරක්ෂා කරන්න.',
    explanationEn:
      'Three golden opening rules: (1) Fight for the center with pawns, (2) Develop Knights and Bishops rapidly, and (3) Castle to keep your King safe.',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'e2e4',
        san: 'e4',
        promptSi: 'පළමුව මධ්‍යය අල්ලා ගන්න: e4.',
        promptEn: 'Step 1: Claim the center with e4.',
      },
      {
        uci: 'e7e5',
        san: 'e5',
        promptSi: 'කළු පිල e5 සමඟ පිළිතුරු දෙයි.',
        promptEn: 'Black replies with e5.',
        autoPlay: true,
      },
      {
        uci: 'g1f3',
        san: 'Nf3',
        promptSi: 'දෙවනුව අශ්වයා ක්‍රීඩාවට එක් කරන්න: Nf3.',
        promptEn: 'Step 2: Develop your Knight with Nf3.',
      },
    ],
  },

  // ================= TACTICAL LESSONS (7) =================
  {
    id: 'tac-1-fork',
    category: 'tactics',
    titleSi: '9. ෆෝක් උපක්‍රමය (Fork)',
    titleEn: '9. The Fork',
    summarySi: 'එක් ඉත්තෙකුගෙන් ප්‍රතිවාදී ඉත්තන් දෙදෙනෙකුට එකවර පහර දීම.',
    summaryEn: 'Attack two valuable enemy pieces at once with a single move.',
    explanationSi:
      'ෆෝක් (Fork) යනු එක් චලනයකින් රජු සහ රූක් (හෝ රැජින) වැනි ඉත්තන් දෙදෙනෙකුට එකවර පහර දීමයි. අශ්වයා ෆෝක් සඳහා ඉතා ප්‍රබලයි.',
    explanationEn:
      'A Fork attacks two or more enemy pieces simultaneously. Knights excel at royal forks because they attack without being attacked back by Kings or Rooks.',
    fen: 'r3k3/ppp2ppp/8/3N4/8/8/PPP2PPP/4K3 w q - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'd5c7',
        san: 'Nxc7+',
        promptSi: 'අශ්වයා c7 වෙත ගෙන ගොස් කළු රජුට සහ a8 රූක්ට එකවර පහර දෙන්න (Nxc7+).',
        promptEn: 'Jump the Knight to c7 to fork the King and the a8 Rook (Nxc7+).',
      },
    ],
  },
  {
    id: 'tac-2-pin',
    category: 'tactics',
    titleSi: '10. පින් උපක්‍රමය (Pin)',
    titleEn: '10. The Pin',
    summarySi: 'පිටුපස සිටින වටිනා ඉත්තා නිසා ඉදිරි ඉත්තා චලනය වීම වළක්වන්න.',
    summaryEn: 'Immobilize a piece because moving it exposes the King or Queen behind it.',
    explanationSi:
      'බිෂොප්, රූක් හෝ රැජින මගින් ඉදිරි ඉත්තෙකුට පහර දෙන විට, එම ඉත්තා චලනය වුවහොත් පිටුපස සිටින රජුට පහර වදින නිසා එයට චලනය විය නොහැකි වීම "පින්" (Pin) නම් වේ.',
    explanationEn:
      'A Pin traps a piece in front of a more valuable piece (especially the King). Pin Black’s d7 Knight to the e8 King with your Bishop.',
    fen: '4k3/3n4/8/8/8/8/4B3/4K3 w - - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'e2b5',
        san: 'Bb5',
        promptSi: 'e2 බිෂොප් b5 වෙත ගෙන ගොස් d7 අශ්වයා කළු රජුට පින් කරන්න (Bb5).',
        promptEn: 'Move your Bishop to b5 to pin the d7 Knight against the Black King (Bb5).',
      },
    ],
  },
  {
    id: 'tac-3-skewer',
    category: 'tactics',
    titleSi: '11. ස්කීවර් උපක්‍රමය (Skewer)',
    titleEn: '11. The Skewer',
    summarySi: 'රජුට චෙක් දී ඉවත් කර, පිටුපස සිටින රැජින අල්ලා ගන්න.',
    summaryEn: 'Force the King to move out of check and win the Queen behind it.',
    explanationSi:
      'ස්කීවර් (Skewer) යනු පින් උපක්‍රමයේ ප්‍රතිවිරුද්ධයයි. ඉදිරියෙන් සිටින රජුට චෙක් දුන් විට රජු ඉවත් විය යුතු අතර, එවිට පිටුපස සිටින රැජින අපට අල්ලා ගත හැකිය.',
    explanationEn:
      'A Skewer is a reverse pin: attack the King first, forcing it aside so you can capture the valuable Queen standing behind it.',
    fen: '4q3/8/8/4k3/8/8/8/R5K1 w - - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'a1e1',
        san: 'Re1+',
        promptSi: 'a1 රූක් e1 වෙත ගෙන ගොස් කළු රජුට චෙක් දෙන්න (Re1+).',
        promptEn: 'Slide your Rook to e1 to skewer the King and Queen (Re1+).',
      },
      {
        uci: 'e5d6',
        san: 'Kd6',
        promptSi: 'කළු රජු ඉවත් වේ.',
        promptEn: 'The Black King moves away.',
        autoPlay: true,
      },
      {
        uci: 'e1e8',
        san: 'Rxe8',
        promptSi: 'දැන් ආරක්ෂාවක් නැති කළු රැජින අල්ලා ගන්න (Rxe8).',
        promptEn: 'Now capture the exposed Black Queen (Rxe8).',
      },
    ],
  },
  {
    id: 'tac-4-discovered',
    category: 'tactics',
    titleSi: '12. විවෘත ප්‍රහාරය (Discovered Attack)',
    titleEn: '12. Discovered Attack',
    summarySi: 'ඉදිරි ඉත්තා ඉවත් කර පිටුපස ඉත්තාගෙන් හදිසි චෙක් පහරක් එල්ල කරන්න.',
    summaryEn: 'Move one piece out of the way to unleash a hidden attack from behind.',
    explanationSi:
      'එක් ඉත්තෙකු චලනය කිරීමෙන් පිටුපස සිටි රූක් හෝ බිෂොප්ගේ පහර රජුට විවෘත වීම විවෘත ප්‍රහාරයයි. මෙහිදී බිෂොප් ඉවත් කර රජුට චෙක් දෙන අතරම කළු රැජිනට පහර දෙන්න.',
    explanationEn:
      'Moving your Bishop off the e-file reveals a check from the e1 Rook while your Bishop attacks Black’s Queen.',
    fen: '4k3/8/8/1q6/4B3/8/8/4R1K1 w - - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'e4c6',
        san: 'Bc6+',
        promptSi: 'e4 බිෂොප් c6 වෙත ගෙන ගොස් ද්විත්ව ප්‍රහාරයක් එල්ල කරන්න (Bc6+).',
        promptEn: 'Play Bc6+! This unleashes a discovered check from the e1 Rook and attacks the Queen.',
      },
    ],
  },
  {
    id: 'tac-5-double-check',
    category: 'tactics',
    titleSi: '13. ද්විත්ව චෙක් (Double Check)',
    titleEn: '13. Double Check',
    summarySi: 'ඉත්තන් දෙදෙනෙකුගෙන් එකවර රජුට චෙක් දීමේ ප්‍රබල උපක්‍රමය.',
    summaryEn: 'Deliver check with two pieces at once—forcing the King to move.',
    explanationSi:
      'ද්විත්ව චෙක් එකකදී ඉත්තන් දෙදෙනෙකු එකවර රජුට පහර දෙන නිසා එය අවහිර කළ නොහැකිය; රජු අනිවාර්යයෙන්ම චලනය විය යුතුය. මෙහිදී එය කෙලින්ම චෙක්මේට් වේ!',
    explanationEn:
      'In a Double Check, two pieces attack the King simultaneously, so blocking or capturing one attacker is impossible. Deliver a devastating double-check mate!',
    fen: '4k2r/5ppp/4N3/8/8/8/8/4R1K1 w - - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'e6g7',
        san: 'Nxg7+',
        promptSi: 'e6 අශ්වයා g7 වෙත ගෙන ගොස් රූක් සහ අශ්වයා දෙදෙනාගෙන්ම ද්විත්ව චෙක් දෙන්න (Nxg7+).',
        promptEn: 'Play Nxg7+ for a powerful Double Check from both the Knight and the e1 Rook!',
      },
    ],
  },
  {
    id: 'tac-6-back-rank',
    category: 'tactics',
    titleSi: '14. පසුපස පේළියේ චෙක්මේට් (Back-Rank Mate)',
    titleEn: '14. Back-Rank Checkmate',
    summarySi: 'තමන්ගේම සෙබළුන්ට කොටු වී සිටින රජු 8 වන පේළියේදී මේට් කරන්න.',
    summaryEn: 'Punish a King trapped behind its own pawns on the 8th rank.',
    explanationSi:
      'කාස්ලිං කළ රජු ඉදිරියේ ඇති සෙබළුන් තිදෙනා චලනය වී නොමැති නම් රජුට ඉහළට පලා යා නොහැකිය. රූක් 8 වන පේළියට ගෙන ගොස් කෙලින්ම චෙක්මේට් කරන්න.',
    explanationEn:
      'When a castled King is boxed in by its own pawns on f7, g7, and h7, a Rook arriving on the 8th rank delivers an instant Back-Rank Checkmate.',
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'd1d8',
        san: 'Rd8#',
        promptSi: 'd1 රූක් d8 වෙත ගෙන ගොස් පසුපස පේළියේ චෙක්මේට් සිදු කරන්න (Rd8#).',
        promptEn: 'Slide the d1 Rook to d8 for Back-Rank Checkmate (Rd8#).',
      },
    ],
  },
  {
    id: 'tac-7-mate-pattern',
    category: 'tactics',
    titleSi: '15. මූලික චෙක්මේට් රටාව (රැජින සහ රජු)',
    titleEn: '15. Basic Checkmate Pattern (Queen & King)',
    summarySi: 'රජුගේ සහාය ඇතිව රැජින යොදා අවසන් චෙක්මේට් ලබා දීම.',
    summaryEn: 'Use your King to support your Queen for a classic kiss-of-death mate.',
    explanationSi:
      'අවසාන ක්‍රීඩාවේදී (Endgame) ඔබේ රජු ප්‍රතිවාදී රජු ඉදිරියට ගෙන විත් රැජිනට ආරක්ෂාව සැපයූ විට, රැජිනට රජු අසලටම ගොස් චෙක්මේට් කළ හැකිය.',
    explanationEn:
      'With your King guarding g7, bring your Queen right next to the Black King on g7 to deliver checkmate.',
    fen: '6k1/8/6K1/8/8/8/1Q6/8 w - - 0 1',
    playerColor: 'w',
    steps: [
      {
        uci: 'b2g7',
        san: 'Qg7#',
        promptSi: 'සුදු රජුගේ ආරක්ෂාව ඇතිව b2 රැජින g7 වෙත ගෙන ගොස් චෙක්මේට් කරන්න (Qg7#).',
        promptEn: 'Move your Queen to g7 (protected by your King) for Checkmate (Qg7#).',
      },
    ],
  },
];
