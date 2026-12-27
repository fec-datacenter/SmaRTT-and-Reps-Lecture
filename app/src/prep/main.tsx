import { mount } from '../kit/mount';
import { nameSite } from '../kit/saved';
import { PrepSite } from './PrepSite';

nameSite('prep');
mount(<PrepSite />);
