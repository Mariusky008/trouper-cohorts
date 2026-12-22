/**
 * ⭐ CLIKME PRO — L'OPTION AVIS : ce que le téléphone monte (`montage-episode.ts`), chez le pro comme chez le client.
 *   · l'invitation : la photo, ses Mini-moi au bord, la place vide entre eux (une silhouette en pointillés) ;
 *   · la vidéo du client : son Mini-moi assis à cette place (son rush clin d'œil), son avis en bulle, puis les compliments ;
 *   · la vidéo-message : le Mini-moi du pro, seul, qui remercie.
 */
import { etoiles } from "@/lib/direct/serie-pro-avis";
import type {
  AvisPublic,
  InvitationPublique,
} from "@/lib/direct/serie-pro-avis-serveur";
import type { PersonnagePublic } from "@/lib/direct/serie-pro-serveur";
import {
  silhouetteAssise,
  type Montage,
  type PersoMontage,
} from "./montage-episode";

export const PLACE = "place";
export const CLIENT = "client";

const enMontage = (p: PersonnagePublic): PersoMontage => ({
  id: p.id,
  nom: p.nom,
  role: p.role,
  calme: p.rushes.calme,
  parle: p.rushes.parle,
  image: p.image,
});
/** Au bord : le premier Mini-moi du pro, la place (ou le client), le second. */
const ordre = (qui: string[], milieu: string) => [
  qui[0],
  milieu,
  ...qui.slice(1),
];

export function montageInvitation(o: {
  commerce: string;
  persos: PersonnagePublic[];
  invitation: Pick<
    InvitationPublique,
    "photoUrl" | "qui" | "repliques" | "scenarioNom"
  >;
}): Montage {
  const persos = [
    ...o.persos.filter((p) => o.invitation.qui.includes(p.id)).map(enMontage),
    {
      id: PLACE,
      nom: "Toi ?",
      role: "client" as const,
      image: silhouetteAssise(),
    },
  ];
  return {
    photo: o.invitation.photoUrl ?? "",
    persos,
    repliques: o.invitation.repliques.map((r) => ({
      qui: r.qui,
      texte: r.texte,
      son: r.son,
    })),
    commerce: o.commerce,
    n: 0,
    jour: "",
    titre: o.invitation.scenarioNom || "Ton avis",
    aSuivre: "",
    annonce: true,
    etiquette: "⭐ Ta place t’attend",
    finBas: "Touche « ✨ Faire mon Mini-moi »",
    toujours: [PLACE],
    ordre: ordre(o.invitation.qui, PLACE),
  };
}

export function montageClient(o: {
  commerce: string;
  persos: PersonnagePublic[];
  invitation: Pick<InvitationPublique, "photoUrl" | "qui">;
  avis: AvisPublic;
}): Montage {
  const a = o.avis;
  const moi: PersoMontage = {
    id: CLIENT,
    nom: a.prenom || "Moi",
    role: "client",
    ...(a.clin ? { calme: a.clin } : {}),
    image: a.image || silhouetteAssise("#7ef0a8"),
  };
  const dit = `${etoiles(a.note)}${a.texte ? ` « ${a.texte} »` : ""}`;
  return {
    photo: o.invitation.photoUrl ?? "",
    persos: [
      ...o.persos.filter((p) => o.invitation.qui.includes(p.id)).map(enMontage),
      moi,
    ],
    repliques: [
      { qui: CLIENT, texte: dit },
      ...a.compliments.map((r) => ({ qui: r.qui, texte: r.texte, son: r.son })),
    ],
    commerce: o.commerce,
    n: 0,
    jour: "",
    titre: a.prenom
      ? `L’avis ${/^[aeiouyhâàéèêëîïôöûüœ]/i.test(a.prenom) ? "d’" : "de "}${a.prenom}`
      : "Mon avis",
    aSuivre: "",
    annonce: true,
    etiquette: etoiles(a.note),
    finBas: "Fais ton Mini-moi, toi aussi",
    toujours: [CLIENT],
    ordre: ordre(o.invitation.qui, CLIENT),
  };
}

export function montageMessage(o: {
  commerce: string;
  photo: string;
  persos: PersonnagePublic[];
  repliques: { qui: string; texte: string; son?: string }[];
}): Montage {
  return {
    photo: o.photo,
    persos: o.persos.map(enMontage),
    repliques: o.repliques.map((r) => ({
      qui: r.qui,
      texte: r.texte,
      son: r.son,
    })),
    commerce: o.commerce,
    n: 0,
    jour: "",
    titre: "Un message pour toi",
    aSuivre: "",
    annonce: true,
    etiquette: "💌 Merci pour ton avis",
    finBas: "",
  };
}
