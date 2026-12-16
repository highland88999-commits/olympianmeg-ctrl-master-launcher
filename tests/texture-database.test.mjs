// Texture database (Dec 2, 2026): every texture Merlin sent tonight,
// one catalog entry each, saved in the repo for the world engine and
// future builds — not as one-off copies.
//
// Verifies lib/textures/catalog.js: 28 entries, unique ids, every file

// in the tree, non-empty, byte-identical (md5) to the file Merlin sent
// and to the md5 recorded in the entry; the status split (25 current,
// 2 alternate, 1 unassigned); and the lookups the world engine uses.
// Entry 19 is the ghost aura (Dec 5) — PROCEDURAL, no file: the
// file/md5 checks skip it (file null, md5 null, bytes is the
// generated RGBA buffer size).
// The Fortress loaders resolve through the catalog — the last test
// proves the Fortress path constants ARE the catalog paths.
//
// MERGED Dec 5, 2026 (push-all-4): head 14 + solar-sail 2 + chain
// hot-metal 1 + lava walls/floors 2 (hermes' lava-floors use text wins)
// + hermes gold-floor + portal-frost 2 + stone 4 + ghost-aura 1 + drones 1 + sentinels emblem 1.
// fire-flames is 'current' now (chain round: flame shell around the
// Ghost Rider chain); rock-grey-green is the only unassigned entry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  TEXTURE_DATABASE,
  textureById,
  texturePath,
  texturesByStatus,
} from '../lib/textures/catalog.js';
import {
  CRYSTAL_FROST_IMAGE,
  FLOOR_WALL_FROST_IMAGE,
  BLUE_LIGHT_IMAGE,
  SNOW_IMAGE,
  MOUNTAIN_BLUE_ROCK_IMAGE,
} from '../lib/fortress/frost-textures.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const USER_FILES = '/home/hatch/workspace/user/files';

// Merlin's original filename per catalog id (the source of truth the
// tree file must match byte-for-byte).
const ORIGINALS = {
  'acid-bubbling': '4F8188F0-6ED1-4E62-9499-8B2E9480F063-photo-9C3F07FA-5742-4705-ADC9-6F1480452076.jpg',
  'blade-runner-car-dragon': 'F107E041-25FC-4A24-8058-7BDB4C48AB0B-photo-20344997-026A-4667-A93A-C8F85B47E62C.jpg',
  'blade-runner-floor-ash': '47042C14-72E5-41D2-955F-1C488F02BD4C-photo-BFF1EBCE-BE17-4707-A2AC-970C0CE71B88.jpg',
  'blade-runner-floor-mosaic': '72141451-4038-4625-B142-FD8EFFE8DC0A-photo-0178FD3E-2E7A-4E3D-9145-DD92B611C318.jpg',
  'blade-runner-proj-anchors': 'E943E025-0309-4629-B3CD-4C79D6DBAB7C-photo-1808C978-EEB7-453C-A343-9840C5968A99.jpg',
  'blade-runner-proj-atom': '046DD211-F882-4872-BED1-75A2386DE649-photo-A872D5C5-D5A9-48B5-898B-6B6649AEE2CB.jpg',
  'blade-runner-proj-blossom': '50826C85-1F1C-494D-ACFF-75695FA98E4B-photo-E4668C87-D54B-4704-8280-963111FFBE39.jpg',
  'blade-runner-proj-bonsai': '16B4785E-087A-464A-91EC-7E0D23351FB3-photo-E1895603-0D95-4ECE-AB07-01688EC3493D.jpg',
  'blade-runner-proj-butterfly': '3AF1D17E-9C5B-4A3D-8BA2-C8C9F7D7BFD7-photo-571C1098-7BB3-4D09-9E44-9B168E82A4A9.jpg',
  'blade-runner-proj-city-map': '0D4AC843-C53B-4D8C-8F99-E99BB6D9E4B3-photo-3E80EDCB-F108-4DE3-9EF0-B705D009E88A.jpg',
  'blade-runner-proj-clock': 'DE5A1AEC-24A7-4546-9BD0-FA8F862FE032-photo-E2664C0F-581F-4FAB-ABDB-D09857D811FB.jpg',
  'blade-runner-proj-cobras': 'CF450BD9-A45D-4676-AF54-35A566E6D452-photo-23D751D2-003D-4AF0-B246-E9AAC0946DD5.jpg',
  'blade-runner-proj-comets': '13AA50CC-773F-43E0-9356-B4AFE3B8FD9F-photo-524286C7-EA04-4468-91EE-756F46BD388E.jpg',
  'blade-runner-proj-compass': 'F3439429-866C-4DF5-8C68-F87F4247FEF0-photo-2849A0F6-040C-48D7-A9A3-E6C90214ABC2.jpg',
  'blade-runner-proj-crown': 'BA296723-8838-41D1-8A61-1B9A622A7229-photo-E96C66D8-338B-467C-80B9-4B58CB1DA68A.jpg',
  'blade-runner-proj-dna': '9E2286F3-9DFE-49E3-857F-0A6FFB25167C-photo-064FB83E-E4D3-4157-9481-DDB82A0CB006.jpg',
  'blade-runner-proj-dragonflies': '7F94ED14-7138-41AD-8DF0-D4AA8B806851-photo-B56CAAF1-7DBA-4F06-9F94-7F81DAE65492.jpg',
  'blade-runner-proj-dragons': '64285A00-7D5E-4B56-941A-E92F49F8A190-photo-C74CEC6A-65F8-48E3-8B1B-24F5669FF063.jpg',
  'blade-runner-proj-eagle': '1332CD01-0EB5-4493-8793-3DA4EE2EEBC2-photo-F65FB133-1A90-45EB-9702-3994D77E4B65.jpg',
  'blade-runner-proj-eyes': '278A2689-DE2C-47FC-99A1-CA887A14F375-photo-C81B3D42-01AF-4A3A-A026-9F4A13C7D0EF.jpg',
  'blade-runner-proj-gears': '21231069-C737-4040-80F3-9147CB6CACD1-photo-1A1B891C-3F25-4B6B-A545-A140FAB73FBE.jpg',
  'blade-runner-proj-geisha': 'CB1D5739-4F29-4F67-BB36-6CA43D418716-photo-6A666FEA-AFF5-422E-898D-8C42C81F7FBF.jpg',
  'blade-runner-proj-hands': 'A22F6CBA-B7C0-428B-A4F0-1C52B2DB7352-photo-4827963B-0989-438C-95A6-0659945FCB32.jpg',
  'blade-runner-proj-hourglass': 'CE7DAD52-D119-4B29-B9E8-8204096C5CE8-photo-F44CCF43-2C07-4C16-9183-DE5E628A1D02.jpg',
  'blade-runner-proj-kanji': '3C4D0601-8DF9-4B04-8FDF-D31354E486D3-photo-372FDB5F-A3FA-4F01-A5CE-AEC637E0B8B1.jpg',
  'blade-runner-proj-key': '9B22C630-761C-41F4-B323-FAC1F50BBFD1-photo-D5F7805E-89C1-4E90-8519-0075F7C8107F.jpg',
  'blade-runner-proj-knight': '2762B89E-65F2-4B40-B44E-7504ABCE43E7-photo-6CE7CA95-0F4C-4ADF-9282-6D1274E14AD2.jpg',
  'blade-runner-proj-lightning': 'BE212CBD-1E54-41D4-8226-2D1A6D9FDECD-photo-A3E6E00F-1E21-46E3-B1F3-7A931B3AD014.jpg',
  'blade-runner-proj-lotus': '1C09F6F4-0AA6-45E8-8146-522B593422B8-photo-2C1B300C-7353-4AB1-BDE6-F213C744F1E7.jpg',
  'blade-runner-proj-mermaid': '353795CB-5D02-48BA-B7AB-283DF52BF26C-photo-0666020D-5D36-4C70-8515-C0105EEFCD7F.jpg',
  'blade-runner-proj-moons': 'C3A3F22A-7953-4C2C-966E-9B86F1E254E5-photo-F2F75CFF-B2E4-4E0C-8132-1CE496DDA118.jpg',
  'blade-runner-proj-omega': '44F8CEC8-F900-4EC3-8D40-3B3212AE95CA-photo-75DBE298-434B-4062-AF15-235AD2564590.jpg',
  'blade-runner-proj-oni-mask': '58ECD76A-B276-4539-9D68-676227B682CA-photo-13F2F152-66BE-4B02-BEC9-EB4CB5AF4628.jpg',
  'blade-runner-proj-orbs': '04675417-41F3-4CC6-8C20-C0C237C0B8DA-photo-A004F119-D105-4BFF-ADBB-829FFBEBAA59.jpg',
  'blade-runner-proj-peacock': '0F1CEDA8-EAE2-4F0A-988D-345F45B4F167-photo-A57ADCB8-1B1E-4EDC-B4B3-E349BAC0CDAA.jpg',
  'blade-runner-proj-phoenix': '294636D1-F396-421A-A912-07B389B21823-photo-C389B11F-BDDC-416D-AD19-A1F3A24051A3.jpg',
  'blade-runner-proj-portal-walker': '2404A2C1-40FA-4BA9-BAEA-FA800D54F3D7-photo-D193B9FF-E409-401E-B925-7B7122C78A9B.jpg',
  'blade-runner-proj-pyramid-eye': 'CCFE8652-467B-41AF-B617-AA3994399CC5-photo-5F896D70-4DE2-4350-8832-193B8BCE3432.jpg',
  'blade-runner-proj-pyramids': '157F557D-0589-420D-BB60-D9FFE7F170C7-photo-BE7BE41C-D5E1-492D-B693-A2AE4F68F8F3.jpg',
  'blade-runner-proj-raven': '09F9233F-F952-4A07-8868-C88352EBC14C-photo-0EE53217-1AED-40A7-B3EE-937AC9051A81.jpg',
  'blade-runner-proj-rose': 'A32D18E6-B70E-4077-8875-677FC28473BE-photo-4F67A47D-505F-4667-8719-09B7600090EA.jpg',
  'blade-runner-proj-samurai': '81403F4F-EEED-4C90-AB32-1A9292F5C144-photo-F3FCFDE2-C823-407C-B105-9D34C10C6EE4.jpg',
  'blade-runner-proj-skyline': 'D72C075C-8AC9-46C3-8431-E25798A4163F-photo-F5B482CC-E957-4D7B-A6B7-7B872E00E39A.jpg',
  'blade-runner-proj-solar-systems': 'B932B085-1B20-4BAC-8BC3-FB6D55FC89BE-photo-4F64C7A9-3704-47E0-8279-461B7A00A0F9.jpg',
  'blade-runner-proj-spaceship': '5F35FA36-252A-4A0A-9FA6-2DFC9D5384D6-photo-0CE3BF5C-E611-41E2-9C25-141B81CCAAB8.jpg',
  'blade-runner-proj-stag': 'AE5FD86E-9D88-4901-8D8B-70B8EEF6A9F9-photo-1A371206-4FBB-45DC-9CE5-625E916C36B1.jpg',
  'blade-runner-proj-starburst': '3D65AB7F-6943-41F7-976D-FA8A7EA22242-photo-00D362C3-1A92-4615-B03E-7258B9F27D70.jpg',
  'blade-runner-proj-sword': '880151C8-FF4C-4CFC-A7F1-363A52A06F27-photo-3374691A-868C-4902-8885-3930DA55873C.jpg',
  'blade-runner-proj-trees': 'F3C2A540-9BC1-487C-8681-16394260F5C7-photo-91940358-2BAF-4FFF-92B5-55E76D444C25.jpg',
  'blade-runner-proj-umbrellas': 'CA70D8B0-5E33-4521-BF6C-C956AF4DDE6A-photo-593D2576-92F4-4575-A35B-45B3E1204370.jpg',
  'blade-runner-proj-volcano': '66072194-2AA8-4F39-B817-F8358E92A21C-photo-35FAC2CF-5B51-4F9B-8FDC-91561D1B12CC.jpg',
  'blade-runner-proj-vortex': '7CEF2B7E-BD55-47A2-A18A-981322D070B2-photo-26162C38-CF18-4BCA-AC58-A3525934D485.jpg',
  'blade-runner-proj-waterfall': '2D535CF3-BE59-4FD1-8AA9-92D3D29ACDC3-photo-2D05BB23-8D67-4DAB-B3C0-3A126209D613.jpg',
  'blade-runner-proj-whales': 'D72DAB7C-B6CC-4C0D-B773-5E32BAE173ED-photo-2CC9E685-6DFD-4A3C-8EB2-C0EE3CA2F5A5.jpg',
  'blade-runner-ruin-bark': 'D0BD5473-A8FC-4464-B4E9-12D48B91FC11-photo-118F416D-F17D-46E5-AD1B-397DAA5D38F1.jpg',
  'blade-runner-ruin-brass': '966BF8C3-1657-4060-B48E-82C73F7709A9-photo-5D409730-B762-4F68-AFA0-1E944AA40DDA.jpg',
  'blade-runner-ruin-brick': '33E12FCA-8C2A-4D6B-B2B9-41F883C6357D-photo-3D27DC38-73A7-493B-A48D-26D898353C3E.jpg',
  'blade-runner-ruin-brick-wall': 'DD83FCD7-E9BD-4353-ACE4-69E7A3A48A52-photo-4AD8E4B0-F85F-48B9-A953-40E282D8252E.jpg',
  'blade-runner-ruin-charred-wood': '6EE66A73-94F9-4047-BFA4-20113C86054C-photo-16209C73-70A1-48ED-BCC2-76848BC2B684.jpg',
  'blade-runner-ruin-concrete': '3600332E-F236-4A81-8852-5177E00EFB88-photo-00F0C8B5-FCCD-4AFE-896B-943A83A8FF6A.jpg',
  'blade-runner-ruin-copper': '9644C6CE-F950-412A-BF5C-661A9BBB156A-photo-A3CFBA02-B9D6-4AE7-9F8B-63831C90032B.jpg',
  'blade-runner-ruin-corrugated': 'C89C7126-C3BF-4FE4-9DF3-3F41B2BF26C3-photo-48519834-E2A9-4E22-8AD9-2552C54FFC2A.jpg',
  'blade-runner-ruin-corrugated-rusted': '66C0ED26-742B-46F9-8FC3-92BE27771B0B-photo-9448F092-5D75-43B1-A9FE-5DA3353C9BA2.jpg',
  'blade-runner-ruin-corrugated-sheets': 'BCE9BA4E-DA91-41EF-8044-AB419C2432E7-photo-F9D94BAF-88DD-4D03-B673-AC7FFF2B48B6.jpg',
  'blade-runner-ruin-cracked-concrete': '79EDAA22-7DAE-4CC7-8824-22A83B1541DD-photo-ACC1F365-C666-4BB9-B266-2C2ED82B1F3F.jpg',
  'blade-runner-ruin-frost-glass': 'D5C46237-69D2-45D1-815E-08A1C5CD1BDC-photo-45D5316E-2395-42B5-9780-A265FACE60A7.jpg',
  'blade-runner-ruin-glass-blocks': '66B448CA-E9A3-4318-B2D7-9E7B556E777C-photo-BCDDEA10-4CA2-4EBD-B134-8839A92821D1.jpg',
  'blade-runner-ruin-glass-concrete': '0655B4D8-4997-413F-A80B-79A91FD64876-photo-A7B2E3CD-B568-45CD-A332-A4E11EEBBE8A.jpg',
  'blade-runner-ruin-grate': '1E99DC40-E978-4638-9020-E9E4DC2CD926-photo-1C36686B-C591-499E-B21E-A22CBBFE149C.jpg',
  'blade-runner-ruin-marble': '3EB919ED-36CD-42B7-BBCD-F4110C253E8B-photo-24F02867-79A9-4CFD-B06A-8B6745EC3A09.jpg',
  'blade-runner-ruin-mesh': '35267D85-AE3B-4EEA-9F7B-DBFE369F421A-photo-EA8E3EE1-F36D-4D2F-917F-AC6A6CFBACD1.jpg',
  'blade-runner-ruin-metal': '47670FFA-7AFF-408A-837C-4E096E08929D-photo-52296E4B-97E5-48FF-9D74-D86C4928A79D.jpg',
  'blade-runner-ruin-mossy-stone': 'F1342380-F0B8-4403-AFB6-94A7E85D5EB6-photo-485B244C-E1A0-4B35-8FEC-FBE5350C8C3E.jpg',
  'blade-runner-ruin-mud-bricks': 'CD81BED8-4606-4E16-978D-3FA968A9E18A-photo-638AA2CB-DA83-47D7-8995-A519C9C1D39D.jpg',
  'blade-runner-ruin-outland': '0C2D9336-D6AD-4663-8968-334AF61DFC0F-photo-12673268-0E19-4848-805E-5536AE622C3E.jpg',
  'blade-runner-ruin-peeling': 'A85918A1-6623-474C-8AAA-62AE0C357225-photo-0B107F8F-0406-422D-8D2F-AC244E7F8AC7.jpg',
  'blade-runner-ruin-peeling-white': '2B2A8564-BE94-4D24-AE49-52F2026033D2-photo-3615391E-D5B7-4FA2-9798-9ACB0E1DE840.jpg',
  'blade-runner-ruin-pipes-wall': 'CA249F0F-B0AE-4C58-B68E-05F5714EC102-photo-EBCF5415-0BB6-469F-BC8B-AE44C8854B05.jpg',
  'blade-runner-ruin-pitted': '5D37D899-2CCD-465B-9698-18A7EB99479B-photo-859412E6-5D65-4F40-9607-9AD33994FEF9.jpg',
  'blade-runner-ruin-plaster': 'CB58DD61-FE9B-43AB-AD20-7CD771168201-photo-8C2A3727-45DA-4BBB-A945-A45FD0EAB8F5.jpg',
  'blade-runner-ruin-posters': 'A5493A71-401C-41FC-8F1C-8FB6C197A424-photo-1E7244CB-BF42-4692-9ECF-DFDC32314A09.jpg',
  'blade-runner-ruin-posters-wall': '5BD51112-91B8-4F1F-BA15-7576F6477C32-photo-7A3056A1-2F14-4472-8226-2B7B991F4AD9.jpg',
  'blade-runner-ruin-ramen-poster': 'F595854D-4AD9-4E0D-A639-9580D52167B9-photo-37AD1171-53EE-4887-8198-0FF6E19404DE.jpg',
  'blade-runner-ruin-ramen-wall': '5484FDA2-EC1C-45BE-B596-823D10814FE0-photo-3AB99041-CD4D-476A-BF96-97A9EBD091BE.jpg',
  'blade-runner-ruin-rebel': 'E6929616-C977-4917-969F-DD48399E3C58-photo-3B61CA4D-9462-4BB3-B18F-372A95D257B1.jpg',
  'blade-runner-ruin-rubble': '9A619BCE-B3F4-4306-9FDE-88C2AFC2B936-photo-1654B437-4170-45A8-8717-25E2CD3987C0.jpg',
  'blade-runner-ruin-rusted-mesh': '10E5B403-5125-4171-A959-9E1CD8447CB2-photo-5C4074BD-E5D8-40F3-A722-061E02CD1E7D.jpg',
  'blade-runner-ruin-scaffold': '9A84F87A-88D4-40C3-B4A6-74F2B4720652-photo-C86AB453-266F-4B30-89D7-09F6314B0519.jpg',
  'blade-runner-ruin-scorched-door': '1ADBBA45-14A9-4F8E-9924-D7F2D27CEA3A-photo-21806AED-F33C-4EB9-AF94-5E1E472CFCCE.jpg',
  'blade-runner-ruin-silver-panels': 'DEDF0E57-97D8-45D8-9078-AAFD5D73AC0F-photo-8F13572A-91D1-4D8E-A600-ECFC6E0D1E48.jpg',
  'blade-runner-ruin-steel-plates': 'C434F2B5-4C58-455F-8783-FD7628D374E1-photo-C3F00330-50CF-45FF-95A7-919E36776450.jpg',
  'blade-runner-ruin-teal-paint': 'A17A57CC-EE68-444F-9C7E-AFE162ABBBFE-photo-260CD3E0-134A-4E73-9EC0-8C45E8496854.jpg',
  'blade-runner-ruin-torn-tapestry': 'FA6F84BD-4548-456A-A01A-51262DEBB05D-photo-2DD90E6C-DDE6-42AC-8E4D-3C20F712ABC7.jpg',
  'blade-runner-ruin-wallpaper-floral': '129C5242-2C2D-4309-8709-3534D90AD722-photo-D2145198-97E7-406E-8A19-919A0F677F1E.jpg',
  'blade-runner-ruin-weathered-wood': 'C8630BD6-9941-4A75-9515-41CD59836CC7-photo-13C8F795-9AB5-4341-B866-30EC13CB0EDD.jpg',
  'blade-runner-ruin-white-paint': '57AB4D85-F60F-4214-AB0C-1C16080ADF70-photo-C5A8CC34-9E05-4942-9B54-FE8A16ACCC83.jpg',
  'blade-runner-ruin-windows': 'BD3D5D95-E2EC-43DD-95F1-6C1A19750F7D-photo-9819B5A5-1BD4-4EA2-8663-865119F47417.jpg',
  'blade-runner-ruin-wires': 'B8C3CCF0-EAD2-4AB1-A4C6-43D8FA71FB3F-photo-6603BD13-00B8-479F-B76A-4CF1F41955B5.jpg',
  'blade-runner-street-oil': '5044D9D9-9753-4E04-AC50-392A2E979154-photo-031C6D1B-403E-4CFB-96F6-3CDC21B176D8.jpg',
  'blade-runner-track-asphalt': 'CA0F5B36-3EA2-4868-825F-81073E9BCDB9-photo-BBAA8F8A-5351-4715-804E-711941E91450.jpg',
  'blade-runner-track-gravel': '4A11DADD-9067-475F-815B-8889D6147B1B-photo-8776421A-4ACA-416F-B7BE-8E23E953CE30.jpg',
  'blade-runner-track-rails': 'D818F267-8F40-4923-AEEC-E37C3A1C1512-photo-1A3C0FAE-DAD9-4DA7-B6E9-C8BA6A8558BB.jpg',
  'blade-runner-train-bridge': 'BE95DAB0-0BD2-49D7-B62C-C164AB02C7A0-photo-3B109641-51EA-459E-94DF-93B2E4E4DC87.jpg',
  'blade-runner-train-bullet': 'A450B5CB-18B1-4FA3-B640-4224FD02FE15-photo-2462496F-B612-4D74-992D-EEF8B7CEAEB0.jpg',
  'blade-runner-train-cargo-crane': 'F6AE70F9-F20F-40F3-8C0B-BBE0D8BFE62B-photo-0ACD6A9D-3025-49E6-B887-828F5FB3608C.jpg',
  'blade-runner-train-clock-tower': '10EF3AB3-B201-4FC2-8C0A-D857E4A5094D-photo-53B588AB-DA42-4F9A-AB99-07253780779D.jpg',
  'blade-runner-train-conductor': '00FE80A5-30DE-4541-BDBF-595D9313F7F6-photo-6E181B00-8B47-4FA4-94DC-5A0CD8E8CD1F.jpg',
  'blade-runner-train-departures': '1BC7E11B-9F14-4A3A-8F1F-8BFB1A4B33F1-photo-2D4D8EB3-8F08-4EB3-93E8-85890308E75C.jpg',
  'blade-runner-train-depot-12': '7532B13E-6576-42E4-8AB6-C25AEADEDDF9-photo-C1BB52B5-DA7D-47D6-B22B-0053263C9303.jpg',
  'blade-runner-train-drive-wheels': '24768110-7DAA-4EAB-936A-59F72FAE31AA-photo-F9C024CE-7DA6-44D0-8EE2-57A947304DA8.jpg',
  'blade-runner-train-level-crossing': '408AD06E-1B4F-4A30-AE5A-B9FE9E445649-photo-8CCC1AF3-C508-4DA6-B8B1-02AC2DFFEE75.jpg',
  'blade-runner-train-locomotive': '30FEF6AC-977A-4713-8F00-EBEE50F5BF37-photo-1528B5B5-B8B7-4478-A10D-07F549C6DF2B.jpg',
  'blade-runner-train-monorail': 'A693BD20-187B-487A-B470-E8A6A4B3DB71-photo-AD4B72FB-40B8-4A57-A441-909578C5FE90.jpg',
  'blade-runner-train-neon-tunnel': 'AB92A7D5-B7A0-4A09-B09F-F26390A61CF0-photo-F40D6B65-3EDB-4511-9833-F4099BF7B05F.jpg',
  'blade-runner-train-nexus-77': '2CE30D42-B3EF-43AF-9BBC-D12B0B42473A-photo-A7F195E0-D96E-4735-A7F8-DABA046D6DF1.jpg',
  'blade-runner-train-platform': '4DBA53F3-A95D-4B2E-878C-E6A7265F1DC1-photo-885D90E4-8251-4314-9D13-A371B0C46FC9.jpg',
  'blade-runner-train-railyard': 'D834EBB5-313B-4334-B60B-BD4F14B329CB-photo-270057DB-8B90-47A9-A975-3845F1F93383.jpg',
  'blade-runner-train-ramen-shop': '21B989FE-6211-4457-BF18-8DE3991B26D2-photo-4AA5AB77-4165-43F8-8FE4-F216BA98537F.jpg',
  'blade-runner-train-route-map': '2BA038BD-D79B-41C1-995F-A12E6B2FB36C-photo-4A223DB2-D28D-457D-B934-92043B15BE67.jpg',
  'blade-runner-train-signal-tower': '7F313F96-0E59-4423-89AD-EDADB05115DA-photo-CA34B44B-9A6C-481C-A028-1AA99931F960.jpg',
  'blade-runner-train-sleeper': '9D9ED517-4F97-4A5C-A8B3-95DF70F960A4-photo-2959B1A4-7CDE-4A41-B810-03EBEC3F8CEF.jpg',
  'blade-runner-train-steam-locomotive': '12CA19AD-71B1-46DC-B7DC-9BE4372A9F18-photo-9350698E-98EA-473A-BBF2-C63968123A98.jpg',
  'blade-runner-train-switchyard': '8B75CE29-39B4-48DD-9BF6-29CC61CD610E-photo-A5307BC7-24B7-43EE-9B45-8B9DE41CC41C.jpg',
  'blade-runner-train-ticket-booth': '310929C1-7F7B-4B68-BE75-1068882BE39A-photo-7E0EB642-07A7-42C9-AB0D-C80C2E324889.jpg',
  'blade-runner-train-tunnel-portal': 'A0062EFB-8B82-4135-98A7-7D82AB8639DB-photo-FEA819E9-F3EB-4350-A2B2-72117AE090D1.jpg',
  'blade-runner-train-viaduct': 'F6A96BEC-D538-4370-BC4F-8F33C987CCE6-photo-A0FA849A-4B20-41FB-B9DC-DDF932FF1434.jpg',
  'blade-runner-wrap-alley-cat': '7A6E9EDE-B165-436B-BF4B-8A4836197D20-photo-905D4010-863F-4B04-81DF-5FE8F4721BAA.jpg',
  'blade-runner-wrap-bamboo': '2F553952-C653-44F3-B65E-588FBF1E8165-photo-BDC5EA09-0A72-440D-B10B-8EC09B9ECE81.jpg',
  'blade-runner-wrap-bear': '3DDA7505-D175-409B-87F3-E8EE32A73A0E-photo-57D47EFD-86B1-4CD0-BA2C-2F10EA0EAEBD.jpg',
  'blade-runner-wrap-bookshop': '6A2B5718-7D13-47B7-9642-F55100102385-photo-653B70B9-EB37-4FD6-BCFB-9E4B7554B21A.jpg',
  'blade-runner-wrap-bridge': '01471FA9-9BEE-4AA3-B59B-D78FB9C78CAD-photo-B5F6F896-7ADC-43A8-A424-482E28450C3B.jpg',
  'blade-runner-wrap-cherry-tree': '8767D6B7-6A51-4819-B4B8-6CABB34D24FA-photo-00531F21-50ED-4C12-90AA-A0573970529D.jpg',
  'blade-runner-wrap-crane': '478A18F3-01FD-4251-861F-06417E77772A-photo-D544B8CF-A94C-4B2C-9C55-BA01BA053AB5.jpg',
  'blade-runner-wrap-cyborg': '33A762D5-39D2-4CCB-8EB6-3BDF6B85EE92-photo-1B8353EB-1BBB-4361-AF9A-8B7EFE95B1C5.jpg',
  'blade-runner-wrap-dragon': 'A9D0814C-9886-4ED4-8C6C-45886D8882D9-photo-EAF968B3-0097-4474-B3AE-428944D88C10.jpg',
  'blade-runner-wrap-ferris-wheel': 'BF1D5FE4-1042-44A4-89F6-10AD0FB28AF7-photo-425C2DD0-97C5-4807-BBE2-77EC3BD99AB9.jpg',
  'blade-runner-wrap-fireflies': 'EB6EED96-DCA0-47B7-8CE3-FB5ABBE14153-photo-0639357C-2F8B-4903-8D1E-5F03042E36E1.jpg',
  'blade-runner-wrap-fox': '93901070-58DA-4FE9-ADD3-E503F1AB2856-photo-0F5320C3-D6E9-403D-A8F2-4DD8ACCA355E.jpg',
  'blade-runner-wrap-geisha': '6BFBC95B-9E06-493D-9EF4-A83A25486867-photo-05A0DC51-2597-422F-96A2-C1E1D371F36B.jpg',
  'blade-runner-wrap-gondola': '56249F1B-48BF-4070-B2A2-8AC016266BD4-photo-305E55A2-CBF0-4C72-A804-4DDD92FFD263.jpg',
  'blade-runner-wrap-harbor': '60B2120D-904D-4809-8810-9800FFB6E1BA-photo-340E4968-0040-4601-BB78-74B5D0FE3FC6.jpg',
  'blade-runner-wrap-hummingbird': 'CB18A714-A408-418D-B809-88E096B0B2FC-photo-BF95001E-9993-43C1-A13A-B49B4788C3B9.jpg',
  'blade-runner-wrap-izakaya': '2182B313-BE66-45F5-B208-187B64DF4D87-photo-BBDE2C5C-847F-4579-BB5B-39C08A975B81.jpg',
  'blade-runner-wrap-jellyfish': 'D6EFF9C1-8296-4819-8567-0AAAFA846815-photo-ACB9FD93-9FA0-4C45-BC44-2E4F78801CDB.jpg',
  'blade-runner-wrap-kobayashi': '490DB90B-0111-4501-9B62-A85088562ADC-photo-87A50178-C66E-44EA-B2A3-DF4F5B648EF9.jpg',
  'blade-runner-wrap-koi': '5EDF17E6-041C-45B0-9493-5B5F8BA656FE-photo-C7DC7000-2FE9-47DE-B333-EF4C5B7F47B2.jpg',
  'blade-runner-wrap-leopard': '06261DF5-3F2A-4CBA-8455-2799BAD6C548-photo-F2C81F8E-2860-4872-A441-8BFA32807FFB.jpg',
  'blade-runner-wrap-lion': '695A3F5E-A5CE-41F7-ABBD-BAAC49047ABE-photo-71966B68-A8E7-4D42-A3F1-0FA1E849D9FF.jpg',
  'blade-runner-wrap-mantis': '55C8CD00-7331-4067-86E8-A306D8C48AC9-photo-19692B7F-EA5E-4697-9276-EC4DB56F8BD5.jpg',
  'blade-runner-wrap-moth': '62610409-EE3E-47B2-9F4C-C58C449D86E5-photo-5F8854FC-4C4B-4785-BAAF-28E0E360889C.jpg',
  'blade-runner-wrap-mountain': '12531E15-EAEF-4DE3-869F-E11C5F3962FE-photo-0059FC03-44A2-4529-8506-0A8798DAA910.jpg',
  'blade-runner-wrap-octopus': 'E5BF5CEF-5FDE-42C7-80D8-A792A90555E7-photo-29E520E0-9C7F-4D2A-B67E-F5B21FEE84EE.jpg',
  'blade-runner-wrap-owl': '1AF78A8C-08A0-4779-86DB-930E4AA32738-photo-859371A9-BB06-440B-989C-25798841C0EE.jpg',
  'blade-runner-wrap-owl-diving': '188D437D-1B8E-4DAA-95DD-7BA757B629DD-photo-7E1FF477-B3A2-4D55-84F4-AB2E4EF45BEE.jpg',
  'blade-runner-wrap-pagoda': 'B1E0E2C3-DBF1-44E0-AC6A-0F1F893985CE-photo-CDB2BB68-B3FF-4584-9289-00829C7FEFAE.jpg',
  'blade-runner-wrap-panther': '30C6E00E-5F62-4BC3-AA60-E529719C04E7-photo-68AEF8CD-ACF8-498F-8F22-8CF480C509B4.jpg',
  'blade-runner-wrap-phoenix': '6ADFB553-6872-4ED0-A1FC-28F6752994C6-photo-70D9017E-A974-4AE3-997D-58532787EF86.jpg',
  'blade-runner-wrap-ramen': 'ACC001A6-3FBB-4963-86AE-8D1B5148D213-photo-43E330CA-DE02-4173-BB97-DB45117BE0D3.jpg',
  'blade-runner-wrap-ramen-market': 'E1E7913B-1ACC-4A90-B496-3D83C52E9718-photo-5E2D6289-5468-4420-8294-944493885128.jpg',
  'blade-runner-wrap-runner': '6F9EDA5C-EC34-4A52-9989-0BB032B33250-photo-EDAD614E-68CD-44B8-9AFC-1E0E00B6455F.jpg',
  'blade-runner-wrap-samurai': '47096FCB-3986-44AD-B907-E54164A20C22-photo-FC2E3509-6183-4DC7-A020-A20A8F445A91.jpg',
  'blade-runner-wrap-scorpion': '2070B5D6-BA99-421C-8BC5-48236A34D23A-photo-A9763CFB-28D5-4BAC-A813-71E3DAED0B53.jpg',
  'blade-runner-wrap-sea-turtle': '841C705F-3300-4A17-BAEE-2856A4A15BBF-photo-1DCB855F-0185-4AD3-AC09-438C86F825A2.jpg',
  'blade-runner-wrap-seahorse': 'AB006458-38BC-4188-A66F-E6162921E804-photo-EE44EE0C-9730-4E2A-B1E8-005BB37D0860.jpg',
  'blade-runner-wrap-signs': '8137203B-14B6-4FC0-AB6B-4B3E353F0442-photo-7B8184B6-A3EE-4C67-A7B5-6FF38B078E6C.jpg',
  'blade-runner-wrap-skull': '419DC2BE-F8E5-4FC6-BC5F-2BF9BC768643-photo-02359092-3104-4710-BECF-2B37718046AC.jpg',
  'blade-runner-wrap-snake': 'A3CA8A69-322B-4837-89EF-1B6958B8ABF0-photo-58B517F8-A7BB-4ABB-9125-8588AC3B8BDF.jpg',
  'blade-runner-wrap-spider': '915B7DDD-FF43-4497-957B-1BE8A9C4D66D-photo-093AB48C-58F5-4527-97E6-C937450345AB.jpg',
  'blade-runner-wrap-surf-rider': '58BEA12A-E931-4846-92D0-FCBC8EBA1BA0-photo-6109588A-8127-44EC-BE28-B8B33761F315.jpg',
  'blade-runner-wrap-tea-house': 'CE4943A0-24BA-4C9C-BC73-06CCB430B8B0-photo-39DC042A-5DAF-4EE9-BA09-EE406C5A486A.jpg',
  'blade-runner-wrap-tiger': 'CF92F497-843C-44DC-AD96-0D20F8FC8A18-photo-21F97123-5C4A-4D7E-A52F-D7FFA466CF01.jpg',
  'blade-runner-wrap-torii': '6E291C46-3F11-4449-957E-24D05D8E254E-photo-D053B96B-8E8B-47BB-A5DA-8FA758BA27E0.jpg',
  'blade-runner-wrap-tram': '5C5797E0-31E0-40B7-B5BC-AC6A5B633F2C-photo-C2A57267-8860-4317-9FFF-8CA587CFBBA7.jpg',
  'blade-runner-wrap-wave': 'DF8D3F32-DA92-4B5F-A57A-7071B23BDF54-photo-895D9D9E-1977-4F6C-9B88-32C453BD32E7.jpg',
  'blade-runner-wrap-windmill': '93623526-DB61-4BC2-BC4C-62ACB254B521-photo-3DB0EEB7-6646-4FF2-8A43-328D1E838E0B.jpg',
  'blade-runner-wrap-wolf': '1C320E5F-25C5-4293-992A-96DB3B35EF21-photo-2E7F76A8-2899-4152-A510-A9D3DD3EDC75.jpg',
  'blood-flesh': '5E93300D-186D-490C-A424-31D057A4045F-photo-9B336F15-7C7C-4C7A-B9C5-AC631DC3CC19.jpg',
  'fire-flames': '12E9C236-576C-4BBD-A573-5754585F72B3-photo-7DFA35A8-F09C-4390-AA45-8AC0A7CB7E31.jpg',
  'fortress-blue-light': '05DC3A7A-BACE-4480-8CE4-04644D27E340-photo-2D180FB8-C4EA-44E0-93F5-E009F75BBD26.jpg',
  'fortress-crystal-frost': '02D8EC46-E256-450C-A5C1-4257E4C86A20-photo-3B257AB2-325C-4D2B-9454-71D54D0315AA.jpg',
  'fortress-frost-floor-walls': 'A7D46355-AD0A-4046-9C3F-C2BE849F47AD-photo-D1BFFF71-85C2-4D10-A6D1-AE7EE14D5597.jpg',
  'fortress-mountain-blue-rock': '540BB153-6E02-4FE1-9A45-4CDA44FB323B-photo-C4A52267-7C35-42F8-9964-7095806C17AF.jpg',
  'fortress-snow': 'AFF32260-3CFA-4C7D-A305-7730F9058856-photo-0EAA8A27-0075-4500-88B6-B0ED0F2D2B79.jpg',
  'ghost-rider-hot-metal': '14D2ECCC-2B6B-4C92-BEF0-1FBE6E1B2606-photo-FC3F7505-6CDD-459F-A33D-68304EBF6A7A.jpg',
  'ghost-rider-lava-floors': 'C4ED2070-BDA5-4329-904D-08453A436DD4-photo-5F13E3A2-9CCF-421B-BE1D-B85E2F94A963.jpg',
  'ghost-rider-lava-walls': '7354FE68-1A04-459A-AA64-A11A111BD819-photo-514E41CC-88F6-45D8-ADE9-3B3CDF973EEE.jpg',
  'hermes-mall-gold-floor': '05470EB0-6624-4935-941C-C4B9D9DEEA46-photo-9BAB0DC9-85DB-4CFE-A8C9-53C7DD8735ED.jpg',
  'hermes-portal-frost': 'C6563F51-4FF3-4D29-B998-0C1E5B779629-photo-D0FFB61A-12E9-4BC1-8299-E629C2646F37.jpg',
  'medusa-lair-floor': '31746D4C-8CC9-456F-9D1B-F71CF972A453-photo-61145944-036F-46D7-87C9-0E679E3068DE.jpg',
  'medusa-lair-walls': '71CE71D5-9FC1-4DEA-8183-9B18A433D6DD-photo-7DDB634E-E6ED-4377-98DD-4B357B57FF51.jpg',
  'medusa-snake-scales': '35F194DE-0277-477E-AFA1-03ACE403D28D-photo-9719CA8C-4C85-4A76-8B05-1422F95735B2.jpg',
  'ocean-water': 'C75ABCD2-F75D-4034-A0A1-0B4C8A28B231-photo-7B276FD3-A7C6-4ED4-87D2-D6CBC9C689E0.jpg',
  'rain-drops': '85E19BEC-A0D1-4E37-A541-982023F743C3-photo-1AC77B19-3E45-4CD3-9544-7FDD1BBD3074.jpg',
  'rock-granite': '595AE0E7-6018-4B79-A017-D2DEB8404624-photo-DD870D59-4210-4FB2-9738-9BD7D278DD98.jpg',
  'rock-grey-green': '4A4A81E2-767A-4FCC-B979-E870EB52B24B-photo-7CD7716F-120F-4F8E-A83F-29D9B04C0A64.jpg',
  'rock-obsidian': 'B9282204-BE12-4F94-A00F-8D86FCBE105A-photo-D1C8A66B-FD47-44FE-9C97-E28952570D84.jpg',
  'rock-sandstone': '200E2328-9091-4119-B428-CAC51C7C3E15-photo-AB5D8CE2-1D7D-4BF4-B3A3-F79C90E74B26.jpg',
  'rock-stone': 'EB9E3C89-9D74-4C2D-A0CF-565E3FF18CCB-photo-85CA6F6C-96C1-4608-AB5B-FC6E7A8D677B.jpg',
  'sentinels-emblem': '414B00BC-9F8D-43A6-A933-B270C300C1EF-photo-CF328511-D20E-4CB1-AC58-84DFE4AA451F.jpg',
  'solar-sail-blue-grid': '48ADAA5C-35B4-4AB5-994F-187BF6C12933-photo-6B3A8664-C309-4E99-A78A-EC75922E6ACD.jpg',
  'solar-sail-gold-panels': 'CE8199F7-54EA-468B-90C3-63C78C03537B-photo-7DE70974-F3FE-4870-843B-A696AFDA42A1.jpg',
  'streaming-drones-gold-streaks': '7068A727-65FD-4B83-B60E-450A0883976B-photo-5D825464-7FF5-48FA-A56B-6D63D42FB2CF.jpg',
};

const md5 = (path) => createHash('md5').update(readFileSync(path)).digest('hex');

// Kit delivery manifest (8 zips verified 8/8, 40/40, 0 problems, Dec 7
// ~02:44): md5 per kit id. The kit originals live inside those zips,
// not as loose files in user/files — so the kit entries below are
// checked against this manifest, not the ORIGINALS map.
const KIT_MD5 = Object.fromEntries(
  readFileSync(join(REPO, '..', 'incoming', 'kit-md5-manifest.txt'), 'utf8')
    .trim().split('\n')
    .map((line) => {
      const [hash, rel] = line.split(/\s+/);
      return [rel.split('/')[1].replace(/\.jpg$/, ''), hash];
    }),
);

// Phase 1 bespoke delivery manifest (7 zips verified 7/7, 18/18,
// 0 problems, Dec 7 ~21:13): md5 per bespoke id. The bespoke
// originals live inside those zips, not as loose files in user/files
// — so the bespoke entries below are checked against this manifest,
// not the ORIGINALS map. Same format as the kit manifest.
const PHASE1_MD5 = Object.fromEntries(
  readFileSync(join(REPO, '..', 'incoming', 'phase1-md5-manifest.txt'), 'utf8')
    .trim().split('\n')
    .map((line) => {
      const [hash, rel] = line.split(/\s+/);
      return [rel.split('/')[1].replace(/\.jpg$/, ''), hash];
    }),
);

// Phase 2/3/4 + Phase 1 extras delivery manifest (24 zips verified
// 24/24, 55/55, 0 problems, Dec 7 ~22:10): md5 per bespoke id. The
// bespoke originals live inside those zips, not as loose files in
// user/files — so the bespoke entries below are checked against this
// manifest, not the ORIGINALS map. Same format as the kit manifest.
const PHASE55_MD5 = Object.fromEntries(
  readFileSync(join(REPO, '..', 'incoming', 'phase55-md5-manifest.txt'), 'utf8')
    .trim().split('\n')
    .map((line) => {
      const [hash, rel] = line.split(/\s+/);
      return [rel.split('/')[1].replace(/\.jpg$/, ''), hash];
    }),
);

// Ship wraps delivery manifest (6 zips verified 6/6, 61/61,
// 0 problems, Dec 8 ~03:00): md5 per ship graphic id. The ship
// originals live inside those zips, not as loose files in user/files
// — so the ship entries below are checked against this manifest,
// not the ORIGINALS map. Format: "md5  name.jpg  1170x1170  N bytes".
const SHIP_MD5 = Object.fromEntries(
  readFileSync(join(REPO, '..', 'incoming', 'ship-graphics-md5-manifest.txt'), 'utf8')
    .trim().split('\n')
    .map((line) => {
      const [hash, name] = line.split(/\s+/);
      return [name.replace(/\.jpg$/, ''), hash];
    }),
);

// Venus Port wraps delivery manifest (1 zip verified 1/1, 4/4,
// 0 problems, Dec 8 ~05:21): md5 per port graphic id. Same
// format as the ship manifest ("md5  name.jpg").
const VENUS_PORT_MD5 = Object.fromEntries(
  readFileSync(join(REPO, '..', 'incoming', 'venus-port-md5-manifest.txt'), 'utf8')
    .trim().split('\n')
    .map((line) => {
      const [hash, name] = line.split(/\s+/);
      return [name.replace(/\.jpg$/, ''), hash];
    }),
);
test('the database holds all 423 textures, unique ids, known statuses', () => {
  // 209 + 40 shared-kit interiors graphics (registered Dec 7 ~02:50)
  // + 18 Phase 1 bespoke interiors graphics (registered Dec 7 ~21:13)
  // + 55 remaining interiors graphics (registered Dec 7 ~22:10: Wallace
  // 10 + K's 8 + LAPD 10 + Vegas 10 + ruins 15 + 2 Phase 1 extras)
  // + 61 ship graphics (registered Dec 8 ~03:00: Astraeus 20 + Ixion
  // 17 + Placeus 24)
  // + 4 Venus Port wraps (registered Dec 8 ~05:21: arm, dome, hab,
  // platform — dark blue metallic)
  // + 36 Jupiter 1 graphics (registered Dec 8 ~09:00: planet 5 +
  // stations 5 + plots 4 + rigs 7 + crewdeck 3 + depot 2 + menu 10).
  assert.equal(TEXTURE_DATABASE.length, 978); // 867 + 111 god-planets (Dec 15; 24 exteriors superseded in place)

  const ids = TEXTURE_DATABASE.map((t) => t.id);
  assert.equal(new Set(ids).size, 978, 'ids are unique');

  for (const t of TEXTURE_DATABASE) {
    // A procedural entry (ghost-aura) has no file and no md5 —
    // the file checks below skip it; everything else still holds.
    assert.ok(t.id && t.name && t.use && t.source,
      `${t.id} carries id + name + use + source`);
    if (t.procedural) {
      assert.equal(t.file, null, `${t.id} is procedural: no file`);
      assert.equal(t.md5, null, `${t.id} is procedural: no md5`);
    } else {
      assert.ok(t.file, `${t.id} carries a file`);
      assert.ok(t.file.startsWith('/textures/'), `${t.id} lives under /textures/`);
      assert.match(t.md5, /^[0-9a-f]{32}$/, `${t.id} records an md5`);
    }
    assert.ok(['current', 'alternate', 'unassigned'].includes(t.status),
      `${t.id} has a known status`);
    assert.ok(Number.isInteger(t.width) && t.width > 0, `${t.id} records width`);
    assert.ok(Number.isInteger(t.height) && t.height > 0, `${t.id} records height`);
    assert.ok(Number.isInteger(t.bytes) && t.bytes > 1000, `${t.id} records bytes`);
  }
  // 9 Phase-1 kit surfaces are 'current'; the other 31 kit surfaces
  // wait for their phases ('unassigned'). The 18 Phase 1 bespoke
  // graphics are 'current' too (Tyrell + Bradbury are live), and so
  // are the 55 remaining (Wallace + K's + LAPD + Vegas + ruins + the
  // 2 Phase 1 extras) — registered so Phase 2/3/4 can build on them —
  // and the 61 ship graphics, registered so the ships round can build
  // on them (wraps wired in lib/ships/wraps.js) — and the 4 Venus
  // Port wraps, registered so this round can build on them (wraps
  // wired in lib/ships/venus-port.js).
  assert.equal(texturesByStatus('current').length, 833);

  assert.equal(texturesByStatus('alternate').length, 2);
  assert.equal(texturesByStatus('unassigned').length, 143); // +111 god-planets awaiting surface wiring
});

test('every database file is in the tree and byte-identical to its catalog md5 (and to Merlin\'s original where one exists)', () => {
  for (const entry of TEXTURE_DATABASE) {
    if (entry.procedural) continue; // no file to check — see the ghost-aura test
    const treePath = join(REPO, 'public', entry.file);
    assert.ok(existsSync(treePath), `${entry.id}: ${entry.file} exists in the tree`);
    assert.equal(statSync(treePath).size, entry.bytes,
      `${entry.id}: tree size matches the catalog`);
    assert.equal(md5(treePath), entry.md5,
      `${entry.id}: tree md5 matches the catalog`);
    // Generated entries (ADDITION 26: the 6 ruin textures made in
    // this tree) have no Merlin original — the tree-file checks
    // above (exists, size, md5 vs the catalog) still apply.
    if (entry.id.startsWith('kit-')) {
      assert.equal(md5(treePath), KIT_MD5[entry.id],
        `${entry.id}: tree md5 matches the delivery manifest`);
    } else if (
      entry.id.startsWith('wallace-') || entry.id.startsWith('k-') ||
      entry.id.startsWith('lapd2099-') || entry.id.startsWith('vegas-') ||
      entry.id.startsWith('ruin-') ||
      entry.id === 'tyrell-window-gold-light' || entry.id === 'bradbury-ceiling-skylight'
    ) {
      // The 55 remaining interiors graphics (Wallace + K's + LAPD +
      // Vegas + ruins + 2 Phase 1 extras): checked against the phase55
      // manifest, not the ORIGINALS map — the originals live in the
      // 24 zips. ('k-' is safe here: kit- ids are caught by the first
      // branch above, so only the 8 K's-apartment ids reach this one.
      // The 2 extras are named here because they start with tyrell- /
      // bradbury- and would otherwise fall into the Phase 1 branch
      // below, whose manifest does not hold them.)
      assert.equal(md5(treePath), PHASE55_MD5[entry.id],
        `${entry.id}: tree md5 matches the delivery manifest`);
    } else if (
      entry.id.startsWith('astraeus-') || entry.id.startsWith('ixion-') ||
      entry.id.startsWith('placeus-')
    ) {
      // The 61 ship graphics (Astraeus + Ixion + Placeus): checked
      // against the ship manifest, not the ORIGINALS map — the
      // originals live in the 6 zips.
      assert.equal(md5(treePath), SHIP_MD5[entry.id],
        `${entry.id}: tree md5 matches the delivery manifest`);
    } else if (entry.id.startsWith('venus-port-')) {
      // The 4 Venus Port wraps (arm, dome, hab, platform): checked
      // against the port manifest, not the ORIGINALS map — the
      // originals live in the 1 zip.
      assert.equal(md5(treePath), VENUS_PORT_MD5[entry.id],
        `${entry.id}: tree md5 matches the delivery manifest`);
    } else if (entry.id.startsWith('tyrell-') || entry.id.startsWith('bradbury-')) {
      assert.equal(md5(treePath), PHASE1_MD5[entry.id],
        `${entry.id}: tree md5 matches the delivery manifest`);
    } else if (!entry.generated) {
      const origPath = join(USER_FILES, ORIGINALS[entry.id]);
      assert.ok(existsSync(origPath), `${entry.id}: Merlin's original is still there`);
      assert.equal(md5(treePath), md5(origPath),
        `${entry.id}: tree file matches Merlin's original byte-for-byte`);
    }
  }
});

test('lookups: by id, by path, by status; unknown id is null', () => {
  assert.equal(textureById('fortress-snow').name, 'Snow');
  assert.equal(texturePath('fortress-snow'), '/textures/fortress/snow.jpg');
  assert.equal(texturePath('rock-sandstone'), '/textures/rock/sandstone.jpg');
  assert.equal(texturePath('rain-drops'), '/textures/rain/rain.jpg');
  assert.equal(texturePath('ocean-water'), '/textures/ocean/ocean.jpg');
  assert.equal(texturePath('blood-flesh'), '/textures/blood/blood.jpg');
  assert.equal(texturePath('acid-bubbling'), '/textures/acid/acid.jpg');
  assert.equal(textureById('rock-sandstone').status, 'current', 'sandstone has its home now: sand grains in sandstorms');
  assert.equal(textureById('fire-flames').status, 'current', 'fire has its home now: the flame shell around the Ghost Rider chain');
  assert.equal(texturePath('ghost-rider-hot-metal'), '/textures/ghost-rider/hot-metal.jpg');
  assert.equal(textureById('ghost-rider-hot-metal').status, 'current', 'hot metal wraps the Ghost Rider chain');
  assert.equal(texturePath('ghost-rider-lava-walls'), '/textures/ghost-rider/lava-walls.jpg');
  assert.equal(textureById('ghost-rider-lava-walls').status, 'current', 'lava walls wrap the Rider world walls');
  assert.equal(texturePath('ghost-rider-lava-floors'), '/textures/ghost-rider/lava-floors.jpg');
  assert.equal(textureById('ghost-rider-lava-floors').status, 'current', 'lava floors has its homes: the Rider floor + the Hermes borders');
  assert.equal(texturePath('hermes-mall-gold-floor'), '/textures/mall/hermes-gold-floor.jpg');
  assert.equal(textureById('hermes-mall-gold-floor').status, 'current', 'gold floor has its home: the Hermes Mall concourse');
  assert.equal(texturePath('hermes-portal-frost'), '/textures/mall/hermes-portal-frost.jpg');
  assert.equal(textureById('hermes-portal-frost').status, 'current', 'portal frost has its home: the Hermes store portal');
  assert.equal(texturePath('solar-sail-gold-panels'), '/textures/solar-sail/gold-panels.jpg');
  assert.equal(textureById('solar-sail-gold-panels').status, 'current', 'gold panels wrap the hub glider sail');
  assert.equal(texturePath('solar-sail-blue-grid'), '/textures/solar-sail/blue-grid.jpg');
  assert.equal(textureById('solar-sail-blue-grid').status, 'current', 'blue grid wraps the hub glider board');
  assert.equal(textureById('no-such-texture'), null);
  assert.equal(texturePath('no-such-texture'), null);
  assert.equal(textureById('ghost-aura').procedural, true, 'ghost-aura is procedural');
  assert.equal(texturePath('ghost-aura'), null, 'a procedural wrap has no path to load');
  assert.deepEqual(
    texturesByStatus('alternate').map((t) => t.id).sort(),
    ['rock-granite', 'rock-obsidian']);
  assert.deepEqual(
    texturesByStatus('unassigned').map((t) => t.id).sort(),
    ['kit-brick-floor', 'kit-brick-wall-weathered', 'kit-ceiling-beams-ducts',
     'kit-ceiling-grate-light', 'kit-ceiling-skylight-rain', 'kit-corridor-floor',
     'kit-corridor-wall', 'kit-hall-ceiling', 'kit-hall-floor', 'kit-hall-wall',
     'kit-metal-ceiling-perforated', 'kit-metal-floor-brushed-dark',
     'kit-metal-wall-ducts-pipes', 'kit-metal-wall-riveted-iron',
     'kit-metal-wall-rusted-corrugated', 'kit-pool-water', 'kit-stair-iron-worn',
     'kit-stone-ceiling-coffered', 'kit-stone-floor-flagstone',
     'kit-stone-floor-polished-dark', 'kit-stone-wall-ashlar', 'kit-stone-wall-carved',
     'kit-stone-wall-rough-granite', 'kit-tile-floor-mexican', 'kit-tile-wall-glazed-brick',
     'kit-tiles-wall-cracked-ceramic', 'kit-tiles-wall-ennis-block', 'kit-wall-signage-band',
     'kit-wood-floor-dark-oak', 'kit-wood-wall-lacquered-panels', 'kit-wood-wall-worn-timber',
     'rock-grey-green']);
  assert.deepEqual(
    texturesByStatus('current').map((t) => t.id).sort(),
    ['acid-bubbling', 'astraeus-bow-ring', 'astraeus-bridge-console', 'astraeus-bridge-floor',
     'astraeus-bridge-wall', 'astraeus-dome-bench', 'astraeus-dome-floor', 'astraeus-dome-wall',
     'astraeus-engine-floor', 'astraeus-exhaust', 'astraeus-forward-hull', 'astraeus-habitat-ring',
     'astraeus-hub-wall', 'astraeus-reactor-core', 'astraeus-reactor-wall', 'astraeus-ring-cabin',
     'astraeus-ring-dining', 'astraeus-ring-floor', 'astraeus-ring-quiet', 'astraeus-ring-wall',
     'astraeus-spine-wall', 'blade-runner-car-dragon', 'blade-runner-floor-ash',
     'blade-runner-floor-mosaic', 'blade-runner-proj-anchors', 'blade-runner-proj-atom',
     'blade-runner-proj-blossom', 'blade-runner-proj-bonsai', 'blade-runner-proj-butterfly',
     'blade-runner-proj-city-map', 'blade-runner-proj-clock', 'blade-runner-proj-cobras',
     'blade-runner-proj-comets', 'blade-runner-proj-compass', 'blade-runner-proj-crown',
     'blade-runner-proj-dna', 'blade-runner-proj-dragonflies', 'blade-runner-proj-dragons',
     'blade-runner-proj-eagle', 'blade-runner-proj-eyes', 'blade-runner-proj-gears',
     'blade-runner-proj-geisha', 'blade-runner-proj-hands', 'blade-runner-proj-hourglass',
     'blade-runner-proj-kanji', 'blade-runner-proj-key', 'blade-runner-proj-knight',
     'blade-runner-proj-lightning', 'blade-runner-proj-lotus', 'blade-runner-proj-mermaid',
     'blade-runner-proj-moons', 'blade-runner-proj-omega', 'blade-runner-proj-oni-mask',
     'blade-runner-proj-orbs', 'blade-runner-proj-peacock', 'blade-runner-proj-phoenix',
     'blade-runner-proj-portal-walker', 'blade-runner-proj-pyramid-eye',
     'blade-runner-proj-pyramids', 'blade-runner-proj-raven', 'blade-runner-proj-rose',
     'blade-runner-proj-samurai', 'blade-runner-proj-skyline', 'blade-runner-proj-solar-systems',
     'blade-runner-proj-spaceship', 'blade-runner-proj-stag', 'blade-runner-proj-starburst',
     'blade-runner-proj-sword', 'blade-runner-proj-trees', 'blade-runner-proj-umbrellas',
     'blade-runner-proj-volcano', 'blade-runner-proj-vortex', 'blade-runner-proj-waterfall',
     'blade-runner-proj-whales', 'blade-runner-ruin-bark', 'blade-runner-ruin-brass',
     'blade-runner-ruin-brick', 'blade-runner-ruin-brick-wall', 'blade-runner-ruin-broken-tiles',
     'blade-runner-ruin-charred-wood', 'blade-runner-ruin-concrete', 'blade-runner-ruin-copper',
     'blade-runner-ruin-corrugated', 'blade-runner-ruin-corrugated-rusted',
     'blade-runner-ruin-corrugated-sheets', 'blade-runner-ruin-cracked-concrete',
     'blade-runner-ruin-frost-glass', 'blade-runner-ruin-glass-blocks',
     'blade-runner-ruin-glass-concrete', 'blade-runner-ruin-grate', 'blade-runner-ruin-marble',
     'blade-runner-ruin-mesh', 'blade-runner-ruin-metal', 'blade-runner-ruin-mossy-stone',
     'blade-runner-ruin-mud-bricks', 'blade-runner-ruin-neon-sign', 'blade-runner-ruin-outland',
     'blade-runner-ruin-peeling', 'blade-runner-ruin-peeling-white', 'blade-runner-ruin-pipes-wall',
     'blade-runner-ruin-pitted', 'blade-runner-ruin-plaster', 'blade-runner-ruin-posters',
     'blade-runner-ruin-posters-wall', 'blade-runner-ruin-ramen-poster',
     'blade-runner-ruin-ramen-wall', 'blade-runner-ruin-rebar-pillars', 'blade-runner-ruin-rebel',
     'blade-runner-ruin-rubble', 'blade-runner-ruin-rusted-door', 'blade-runner-ruin-rusted-mesh',
     'blade-runner-ruin-scaffold', 'blade-runner-ruin-scorched-door',
     'blade-runner-ruin-silver-panels', 'blade-runner-ruin-steel-plates',
     'blade-runner-ruin-teal-paint', 'blade-runner-ruin-torn-billboard',
     'blade-runner-ruin-torn-tapestry', 'blade-runner-ruin-vent-glow',
     'blade-runner-ruin-wallpaper-floral', 'blade-runner-ruin-weathered-wood',
     'blade-runner-ruin-white-paint', 'blade-runner-ruin-windows', 'blade-runner-ruin-wires',
     'blade-runner-street-oil', 'blade-runner-track-asphalt', 'blade-runner-track-gravel',
     'blade-runner-track-rails', 'blade-runner-train-bridge', 'blade-runner-train-bullet',
     'blade-runner-train-cargo-crane', 'blade-runner-train-clock-tower',
     'blade-runner-train-conductor', 'blade-runner-train-departures', 'blade-runner-train-depot-12',
     'blade-runner-train-drive-wheels', 'blade-runner-train-level-crossing',
     'blade-runner-train-locomotive', 'blade-runner-train-monorail',
     'blade-runner-train-neon-tunnel', 'blade-runner-train-nexus-77', 'blade-runner-train-platform',
     'blade-runner-train-railyard', 'blade-runner-train-ramen-shop', 'blade-runner-train-route-map',
     'blade-runner-train-signal-tower', 'blade-runner-train-sleeper',
     'blade-runner-train-steam-locomotive', 'blade-runner-train-switchyard',
     'blade-runner-train-ticket-booth', 'blade-runner-train-tunnel-portal',
     'blade-runner-train-viaduct', 'blade-runner-wrap-alley-cat', 'blade-runner-wrap-bamboo',
     'blade-runner-wrap-bear', 'blade-runner-wrap-bookshop', 'blade-runner-wrap-bridge',
     'blade-runner-wrap-cherry-tree', 'blade-runner-wrap-crane', 'blade-runner-wrap-cyborg',
     'blade-runner-wrap-dragon', 'blade-runner-wrap-ferris-wheel', 'blade-runner-wrap-fireflies',
     'blade-runner-wrap-fox', 'blade-runner-wrap-geisha', 'blade-runner-wrap-gondola',
     'blade-runner-wrap-harbor', 'blade-runner-wrap-hummingbird', 'blade-runner-wrap-izakaya',
     'blade-runner-wrap-jellyfish', 'blade-runner-wrap-kobayashi', 'blade-runner-wrap-koi',
     'blade-runner-wrap-leopard', 'blade-runner-wrap-lion', 'blade-runner-wrap-mantis',
     'blade-runner-wrap-moth', 'blade-runner-wrap-mountain', 'blade-runner-wrap-octopus',
     'blade-runner-wrap-owl', 'blade-runner-wrap-owl-diving', 'blade-runner-wrap-pagoda',
     'blade-runner-wrap-panther', 'blade-runner-wrap-phoenix', 'blade-runner-wrap-ramen',
     'blade-runner-wrap-ramen-market', 'blade-runner-wrap-runner', 'blade-runner-wrap-samurai',
     'blade-runner-wrap-scorpion', 'blade-runner-wrap-sea-turtle', 'blade-runner-wrap-seahorse',
     'blade-runner-wrap-signs', 'blade-runner-wrap-skull', 'blade-runner-wrap-snake',
     'blade-runner-wrap-spider', 'blade-runner-wrap-surf-rider', 'blade-runner-wrap-tea-house',
     'blade-runner-wrap-tiger', 'blade-runner-wrap-torii', 'blade-runner-wrap-tram',
     'blade-runner-wrap-wave', 'blade-runner-wrap-windmill', 'blade-runner-wrap-wolf',
     'blood-flesh', 'bradbury-balcony-iron', 'bradbury-ceiling-skylight',
     'bradbury-court-floor-tile', 'bradbury-court-wall-glazed-brick', 'bradbury-ironwork',
     'bradbury-lift-cage', 'bradbury-oak', 'bradbury-sebastian-floor', 'bradbury-sebastian-wall',
     'bradbury-stair-marble', 'fire-flames', 'fortress-blue-light', 'fortress-crystal-frost',
     'fortress-frost-floor-walls', 'fortress-mountain-blue-rock', 'fortress-snow', 'ghost-aura',
     'ghost-rider-hot-metal', 'ghost-rider-lava-floors', 'ghost-rider-lava-walls',
     'hermes-mall-gold-floor', 'hermes-portal-frost', 'ixion-belly', 'ixion-cockpit-console',
     'ixion-cockpit-floor', 'ixion-cockpit-wall', 'ixion-drive-room', 'ixion-hall',
     'ixion-hall-floor', 'ixion-hall-wall', 'ixion-hollow-rail', 'ixion-hollow-wall', 'ixion-hull',
     'ixion-pod', 'ixion-pod-room', 'ixion-ring-deck', 'ixion-ring-floor', 'ixion-ring-wall',
     'ixion-track', 'k-bathroom-tile', 'k-bed-area', 'k-ceiling-joi-projector', 'k-flat-ceiling',
     'k-flat-floor-prefab', 'k-flat-tile-falling', 'k-flat-wall-prefab', 'k-kitchen-wall-ennis',
     'kit-archway-open', 'kit-basement-ceiling-pipes', 'kit-basement-floor',
     'kit-basement-wall-damp-concrete', 'kit-elevator-car-glass', 'kit-elevator-shaft',
     'kit-portal-frame-neon', 'kit-portal-glow-face', 'kit-stair-marble', 'lapd2099-bullpen-floor',
     'lapd2099-cabinet-floor', 'lapd2099-cabinet-wall', 'lapd2099-ceiling-grate',
     'lapd2099-comms-wall', 'lapd2099-corridor-wall', 'lapd2099-desk-gadget',
     'lapd2099-intake-wall', 'lapd2099-platform', 'lapd2099-testroom-wall', 'medusa-lair-floor',
     'medusa-lair-walls', 'medusa-snake-scales', 'ocean-water', 'placeus-antenna',
     'placeus-cockpit-console', 'placeus-cockpit-floor', 'placeus-engine-wall',
     'placeus-farm-floor', 'placeus-farm-tank', 'placeus-farm-vault', 'placeus-farm-wall',
     'placeus-food-cold', 'placeus-food-floor', 'placeus-food-table', 'placeus-food-wall',
     'placeus-gold-disc', 'placeus-hull', 'placeus-jet', 'placeus-jet-glow', 'placeus-med-console',
     'placeus-med-floor', 'placeus-med-surgical', 'placeus-med-therapy', 'placeus-med-wall',
     'placeus-nose', 'placeus-pod-room', 'placeus-sensor', 'rain-drops', 'rock-sandstone',
     'rock-stone', 'ruin-basement-flooded', 'ruin-ceiling-leaning-slab',
     'ruin-concrete-water-stained', 'ruin-floor-ash', 'ruin-floor-rubble', 'ruin-glow-emissive',
     'ruin-metal-rusted', 'ruin-moss-vines', 'ruin-portal-frame', 'ruin-posters-torn',
     'ruin-rebar-exposed', 'ruin-stair-collapsed', 'ruin-vent-bent', 'ruin-wall-broken-concrete',
     'ruin-wall-collapsed', 'sentinels-emblem', 'solar-sail-blue-grid', 'solar-sail-gold-panels',
     'streaming-drones-gold-streaks', 'tyrell-bedchamber-floor', 'tyrell-bedchamber-wall',
     'tyrell-chamber-floor', 'tyrell-chamber-wall', 'tyrell-column-wrap', 'tyrell-corridor-wall',
     'tyrell-hall-ceiling', 'tyrell-hall-floor-black-marble', 'tyrell-hall-wall-black-marble',
     'tyrell-window-gold-light', 'vegas-amber-wall', 'vegas-casino-ceiling',
     'vegas-corridor-tripwire', 'vegas-deckard-room-floor', 'vegas-deckard-room-wall',
     'vegas-lobby-floor', 'vegas-lobby-wall', 'vegas-showroom-ceiling', 'vegas-stage-hologram',
     'vegas-statue-base', 'venus-port-arm', 'venus-port-dome', 'venus-port-hab',
     'venus-port-platform', 'wallace-archive-cabinet-wall', 'wallace-chamber-ceiling',
     'wallace-chamber-floor-stone', 'wallace-chamber-wall-wood', 'wallace-creche-floor',
     'wallace-creche-wall', 'wallace-luv-office-wall', 'wallace-nightingale-floor',
     'wallace-pool-water', 'wallace-reception-wall'
    ]);

});

test('the Fortress world loads its textures FROM the database entries', () => {
  assert.equal(CRYSTAL_FROST_IMAGE, texturePath('fortress-crystal-frost'));
  assert.equal(FLOOR_WALL_FROST_IMAGE, texturePath('fortress-frost-floor-walls'));
  assert.equal(BLUE_LIGHT_IMAGE, texturePath('fortress-blue-light'));
  assert.equal(SNOW_IMAGE, texturePath('fortress-snow'));
  assert.equal(MOUNTAIN_BLUE_ROCK_IMAGE, texturePath('fortress-mountain-blue-rock'));
});
