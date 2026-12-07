export interface DistrictEntry {
  name: string;
  upazilas: string[];
}

export const BANGLADESH_DISTRICTS: DistrictEntry[] = [
  {
    name: 'Dhaka',
    upazilas: [
      'Banani',
      'Baridhara',
      'Bashundhara R/A',
      'Dhanmondi',
      'Gulshan',
      'Mirpur',
      'Mohammadpur',
      'Motijheel',
      'Niketan',
      'Savar',
      'Uttara',
      'Keraniganj',
    ],
  },
  {
    name: 'Chattogram',
    upazilas: [
      'Agrabad',
      'Halishahar',
      'Khulshi',
      'Nasirabad',
      'Panchlaish',
      'Patenga',
      'Pahartali',
      'Hathazari',
    ],
  },
  {
    name: 'Sylhet',
    upazilas: [
      'Amberkhana',
      'Beanibazar',
      'Jindabazar',
      'Shahjalal Upashahar',
      'Sylhet Sadar',
      'Zindabazar',
    ],
  },
  {
    name: 'Rajshahi',
    upazilas: ['Boalia', 'Motihar', 'Rajpara', 'Shah Makhdum', 'Paba'],
  },
  {
    name: 'Khulna',
    upazilas: ['Daulatpur', 'Khalishpur', 'Khulna Sadar', 'Sonadanga', 'Dumuria'],
  },
  {
    name: 'Barishal',
    upazilas: ['Barishal Sadar', 'Bakerganj', 'Babuganj', 'Banaripara'],
  },
  {
    name: 'Rangpur',
    upazilas: ['Rangpur Sadar', 'Badarganj', 'Gangachara', 'Pirganj'],
  },
  {
    name: 'Mymensingh',
    upazilas: ['Mymensingh Sadar', 'Bhaluka', 'Muktagachha', 'Trishal'],
  },
  {
    name: 'Gazipur',
    upazilas: ['Gazipur Sadar', 'Kaliakair', 'Kapasia', 'Sreepur', 'Tongi'],
  },
  {
    name: 'Narayanganj',
    upazilas: ['Narayanganj Sadar', 'Bandar', 'Fatullah', 'Rupganj', 'Siddhirganj'],
  },
  {
    name: 'Cumilla',
    upazilas: ['Cumilla Sadar', 'Chauddagram', 'Daudkandi', 'Laksam'],
  },
  {
    name: "Cox's Bazar",
    upazilas: ["Cox's Bazar Sadar", 'Chakaria', 'Ramu', 'Teknaf', 'Ukhiya'],
  },
  {
    name: 'Bogura',
    upazilas: ['Bogura Sadar', 'Sherpur', 'Shibganj', 'Sariakandi'],
  },
  {
    name: 'Jashore',
    upazilas: ['Jashore Sadar', 'Abhaynagar', 'Benapole', 'Jhikargachha'],
  },
];
