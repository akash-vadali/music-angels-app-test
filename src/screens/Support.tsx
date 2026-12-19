import { Image, Text, View } from 'react-native';
import { Button } from '../components/controls';
import { Page, Row } from '../components/layout';
import { useCommunity } from '../data/CommunityProvider';
import { useNav } from '../navigation';
import { ui } from '../theme';

const site = 'https://www.musicangelsinc.com';
export function Support() {
  const { t } = useCommunity();
  const { push } = useNav();
  return (
    <>
      <View style={[ui.section, ui.line]}>
        <Text style={ui.subheading}>{t('Music as a bridge', 'La música como puente')}</Text>
        <Text style={ui.body}>
          {t(
            'A recital in a senior residence, a first duet with a mentor, a workshop led by a music therapist. Every gift helps bring musicians and listeners together.',
            'Un concierto en una residencia, un primer dúo con un tutor o un taller de musicoterapia. Cada donación ayuda a reunir a músicos y oyentes.',
          )}
        </Text>
      </View>
      <Row
        label={t('Donate & Gifting', 'Donaciones y regalos')}
        icon="gift"
        subtitle={t('Honor someone or give directly', 'Haz un homenaje o una donación directa')}
        onPress={() => push({ screen: 'donate' })}
      />
      <Row
        label="Music Angels Marketplace"
        icon="shopping-bag"
        subtitle={t('Shop in support of the community', 'Compra para apoyar a la comunidad')}
        onPress={() => push({ screen: 'market' })}
      />
      <Row
        label={t('About Music Angels Inc.', 'Sobre Music Angels Inc.')}
        icon="music"
        onPress={() => push({ screen: 'about' })}
      />
    </>
  );
}

export function About() {
  const { openLink, t } = useCommunity();
  return (
    <Page>
      <View style={ui.paper}>
        <Image
          source={require('../../assets/violin-spot.png')}
          resizeMode="contain"
          accessible={false}
          style={{ width: '65%', height: 102, alignSelf: 'center', marginVertical: 8 }}
        />
        <Text style={ui.eyebrow}>{t('Our mission', 'Nuestra misión')}</Text>
        <Text style={ui.heading}>Music Angels Inc.</Text>
        <Text style={ui.body}>
          {t(
            'Music Angels teaches students and musicians how music can offer hope and comfort to people facing illness, loneliness or difficult times. We connect young performers with mentors and introduce our community to the work of music therapists.',
            'Music Angels enseña a estudiantes y músicos cómo la música puede dar esperanza y consuelo ante la enfermedad, la soledad o los momentos difíciles. Conectamos a jóvenes intérpretes con tutores y acercamos la musicoterapia a la comunidad.',
          )}
        </Text>
        <Button
          tone="outline"
          icon="external-link"
          label={t('Read our story', 'Nuestra historia')}
          onPress={() => openLink(site + '/about-us')}
        />
      </View>
      <Row
        label={t('Student membership form', 'Solicitud para estudiantes')}
        icon="external-link"
        onPress={() => openLink('https://forms.gle/6KVUxSi4SgjiwpUv6')}
      />
      <Row
        label={t('Adult membership form', 'Solicitud para adultos')}
        icon="external-link"
        onPress={() => openLink('https://forms.gle/gmexESG9B9KVdY7W9')}
      />
      <Row label="musicangelsinc.com" icon="globe" onPress={() => openLink(site + '/')} />
    </Page>
  );
}

export function Giving({ market }: { market: boolean }) {
  const { t, openLink } = useCommunity();
  return (
    <Page>
      <View style={ui.paper}>
        <Text style={ui.eyebrow}>{t('Support Music Angels', 'Apoya a Music Angels')}</Text>
        <Text style={ui.heading}>
          {market ? 'Music Angels Marketplace' : t('Donate & Gifting', 'Donaciones y regalos')}
        </Text>
        <Text style={ui.body}>
          {market
            ? t(
                'Browse the current collection and find a gift for a musician or music lover. On the Marketplace page, choose “Start Shopping Here” to see the offerings.',
                'Explora la colección y busca un regalo para un músico o amante de la música. En la página de la tienda, elige “Start Shopping Here” para ver los productos.',
              )
            : t(
                'Make a gift to support outreach concerts, music therapy education and mentorship for young musicians.',
                'Contribuye a los conciertos comunitarios, la educación en musicoterapia y las mentorías para jóvenes músicos.',
              )}
        </Text>
        <Button
          icon="external-link"
          label={
            market
              ? t('Visit the Marketplace', 'Visitar la tienda')
              : t('Visit the donation page', 'Ir a la página de donaciones')
          }
          onPress={() => openLink(site + (market ? '/music-angels-marketplace' : '/donate'))}
        />
        <Text style={ui.small}>
          {t(
            'Opens musicangelsinc.com. This app does not collect payment details.',
            'Se abrirá musicangelsinc.com. La aplicación no recopila datos de pago.',
          )}
        </Text>
      </View>
      {!market && (
        <>
          <View style={[ui.section, ui.line]}>
            <Text style={ui.subheading}>{t('Give in someone’s name', 'Haz un regalo en su nombre')}</Text>
            <Text style={ui.body}>
              {t(
                'Celebrate a special occasion or remember a loved one. Visit the official giving page for dedication options and current payment instructions.',
                'Celebra una ocasión especial o recuerda a un ser querido. Consulta la página oficial para ver las dedicatorias y las formas de pago.',
              )}
            </Text>
          </View>
          <View style={[ui.section, ui.line]}>
            <Text style={ui.subheading}>{t('Employer matching', 'Aportaciones de empresas')}</Text>
            <Text style={ui.body}>
              {t(
                'Ask your employer whether they match charitable gifts or offer a grant for your volunteer hours.',
                'Pregunta a tu empresa si iguala las donaciones o concede ayudas por horas de voluntariado.',
              )}
            </Text>
          </View>
        </>
      )}
      <Row
        label={t('Contact Music Angels', 'Contactar con Music Angels')}
        icon="mail"
        onPress={() => openLink(site + '/contact-us')}
      />
    </Page>
  );
}
