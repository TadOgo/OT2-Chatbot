export const SLOT_COUNT = 11

export const SLOT_LABELS = ['1','2','3','4','5','6','7','8','9','10','11']

export const LABWARE_OPTIONS = [
  { id: 'opentrons_96_tiprack_300ul',         name: '300µL Tip Rack',         short: 'Tips 300',  type: 'tiprack' },
  { id: 'opentrons_96_tiprack_20ul',          name: '20µL Tip Rack',          short: 'Tips 20',   type: 'tiprack' },
  { id: 'opentrons_96_tiprack_1000ul',        name: '1000µL Tip Rack',        short: 'Tips 1000', type: 'tiprack' },
  { id: 'corning_96_wellplate_360ul_flat',     name: '96 Well Plate (Corning)', short: '96 Plate', type: 'plate' },
  { id: 'nest_96_wellplate_200ul_flat',        name: '96 Well Plate (NEST)',    short: '96 NEST',  type: 'plate' },
  { id: 'agilent_1_reservoir_290ml',           name: 'Reservoir 290mL',        short: 'Reservoir', type: 'reservoir' },
  { id: 'nest_12_reservoir_15ml',              name: '12-Channel Reservoir',   short: '12 Res',    type: 'reservoir' },
  { id: 'opentrons_24_tuberack_eppendorf_1.5ml_safelock_snapcap', name: 'Eppendorf Tube Rack', short: 'Tubes', type: 'tuberack' },
  { id: 'opentrons_10_tuberack_falcon_4x50ml_6x15ml_conical', name: 'Falcon Tube Rack', short: 'Falcons', type: 'tuberack' },
]

export const PIPETTE_OPTIONS = [
  { id: '',                      name: 'None' },
  { id: 'p20_single_gen2',      name: 'P20 Single GEN2' },
  { id: 'p300_single_gen2',     name: 'P300 Single GEN2' },
  { id: 'p1000_single_gen2',    name: 'P1000 Single GEN2' },
  { id: 'p20_multi_gen2',       name: 'P20 8-Channel GEN2' },
  { id: 'p300_multi_gen2',      name: 'P300 8-Channel GEN2' },
]

export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
export const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
