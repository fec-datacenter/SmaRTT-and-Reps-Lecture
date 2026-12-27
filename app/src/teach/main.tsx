import { mount } from '../kit/mount';
import { nameSite } from '../kit/saved';
import { TeacherView } from './TeacherView';

nameSite('teach');
mount(<TeacherView />);
